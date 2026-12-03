/** Server functions for the tenant app. Each one checks the caller is the tenant of the flat it touches. */
import { createServerFn } from '@tanstack/react-start'
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'

import { db, t } from '../../db/index.js'
import { UserError, currentUser, findProfile, requireTenantUnit, tenantUnit } from '../server/auth'
import { aiAnswer, aiReadScreenshot, aiTriage } from '../server/ai'
import { autopilotOf, checkPayment, getReading, logEvent, saveReading, utrIsNew } from '../server/autopilot'
import { allocate, ensureCharges, shapeCharge } from '../server/billing'
import { saveFile } from '../server/files'
import { advanceTimeline, first, randomCode, receiptNo } from '../server/helpers'
import { notify } from '../server/notify'
import { tenantView } from '../server/views'
import { addDays, money, monthLabel, today } from './format'
import { CATEGORY_LABEL, answer, triageRequest } from './smart'
import type { Category, Priority } from './types'

export const getTenantData = createServerFn({ method: 'GET' }).handler(async () => {
  const { profile, unit, property, owner } = await requireTenantUnit()
  return tenantView(profile, unit, property, owner)
})

/** Boot call for the tenant screens: says where to send people who aren't a linked tenant, or returns their data. */
export const getTenantApp = createServerFn({ method: 'GET' }).handler(async () => {
  const user = await currentUser()
  if (!user) return { status: 'signed-out' as const }
  const profile = await findProfile(user.id)
  if (!profile) return { status: 'setup' as const }
  if (profile.role === 'owner') return { status: 'owner' as const }
  const row = await tenantUnit(profile.id)
  if (!row) return { status: 'setup' as const }
  return { status: 'ok' as const, data: await tenantView(profile, row.unit, row.property, row.owner) }
})

/* ---------------- Payments ---------------- */

const formFile = (fd: FormData, key = 'file') => {
  const f = fd.get(key)
  return f instanceof File && f.size > 0 ? f : null
}

export const readPaymentScreenshot = createServerFn({ method: 'POST' })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new UserError('Choose a screenshot.')
    const file = formFile(input)
    if (!file) throw new UserError('Choose a screenshot.')
    return file
  })
  .handler(async ({ data: file }) => {
    const { unit } = await requireTenantUnit()
    const saved = await saveFile(unit.id, 'payments', file, 'image')
    const r = await aiReadScreenshot(saved.data, saved.type)
    await saveReading(saved.key, r).catch((e) => console.error('Could not keep the screenshot reading:', e))
    return {
      key: saved.key,
      read: !!r?.isPaymentScreenshot,
      utr: r?.isPaymentScreenshot && /^[A-Za-z0-9]{6,22}$/.test(r.utr) ? r.utr : undefined,
      amount: r?.amount || undefined,
      app: r?.app || undefined,
      status: r?.status ?? 'unknown',
    }
  })

export const reportPayment = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      chargeIds: z.array(z.string().regex(/^\d+$/)).min(1).max(13),
      amount: z.number().int().positive().max(10_000_000),
      utr: z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9]{6,22}$/)
        .optional(),
      app: z.string().trim().max(40).optional(),
      method: z.enum(['upi', 'bank']).default('upi'),
      screenshotKey: z.string().max(200).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { profile, unit, property, owner } = await requireTenantUnit()
    const ids = data.chargeIds.map(Number)
    const rows = await db.select().from(t.charges).where(and(eq(t.charges.unitId, unit.id), inArray(t.charges.id, ids)))
    if (rows.length !== ids.length) throw new UserError('Those bills aren’t on your account. Refresh and try again.')
    const open = rows.reduce((s, c) => s + shapeCharge(c, unit).balance, 0)
    if (data.amount > open) throw new UserError(`That’s more than the ${money(open)} due on those months.`)
    if (data.screenshotKey && !data.screenshotKey.startsWith(`u${unit.id}/payments/`)) throw new UserError('That screenshot isn’t yours.')
    if (data.utr) {
      const [dupe] = await db.select({ id: t.payments.id }).from(t.payments).where(and(eq(t.payments.unitId, unit.id), eq(t.payments.utr, data.utr)))
      if (dupe) throw new UserError('A payment with this UTR is already reported.')
    }

    // Smart check: compare the screenshot (read by AI when it was attached) with what the tenant is reporting.
    const reading = data.screenshotKey ? await getReading(data.screenshotKey).catch(() => null) : null
    const checks = data.screenshotKey ? checkPayment(reading, { amount: data.amount, utr: data.utr, utrUnique: data.utr ? await utrIsNew(data.utr) : false, owner }) : null
    const auto = !!checks?.verified && autopilotOf(owner).autoConfirm

    const { allocations } = await allocate(unit.id, data.amount, ids, auto ? 'paid' : 'pending')
    const now = today()
    const earliest = rows.filter((c) => allocations.some((a) => a.chargeId === c.id)).sort((a, b) => a.month.localeCompare(b.month))[0]
    const [p] = await db
      .insert(t.payments)
      .values({
        unitId: unit.id,
        tenantId: profile.id,
        amount: data.amount,
        paidOn: now,
        method: data.method,
        app: data.app,
        utr: data.utr,
        allocations,
        status: auto ? 'confirmed' : 'pending',
        onTime: !earliest || now <= addDays(earliest.dueDate, unit.graceDays),
        screenshotKey: data.screenshotKey,
        checks,
        autoConfirmed: auto,
        confirmedAt: auto ? new Date() : null,
      })
      .returning()
    const months = allocations.map((a) => monthLabel(a.month, true)).join(', ')

    if (auto) {
      const [done] = await db
        .update(t.payments)
        .set({ receiptNo: receiptNo(p.id, p.paidOn), verifyCode: randomCode(10) })
        .where(eq(t.payments.id, p.id))
        .returning()
      await notify(profile.id, {
        title: 'Payment confirmed instantly',
        text: `Your screenshot matched ${money(data.amount)} to ${first(owner.fullName)} for ${months}. Receipt ${done.receiptNo} is ready.`,
        icon: 'checkCircle',
        color: 'var(--green-fill)',
        link: `/payments/${p.id}`,
      })
      await notify(property.ownerId, {
        title: `Auto-confirmed ${money(data.amount)} from ${first(profile.fullName)}`,
        text: `${unit.label} · ${months}${data.utr ? ` · UTR ${data.utr}` : ''}. The screenshot matched the amount, your name and a new UTR. Undo it from the payment if it isn’t in your bank.`,
        icon: 'sparkle',
        color: 'var(--green-fill)',
        link: `/owner/payments/${p.id}`,
      })
      await logEvent(property.ownerId, { kind: 'confirm', title: `Confirmed ${money(data.amount)} from ${profile.fullName}`, text: `${unit.label} · ${months}`, link: `/owner/payments/${p.id}`, amount: data.amount })
      return { id: String(p.id), autoConfirmed: true }
    }

    await notify(property.ownerId, {
      title: `${first(profile.fullName)} paid ${money(data.amount)}`,
      text: `${unit.label} · ${months}${data.utr ? ` · UTR ${data.utr}` : ''}.${checks?.verified ? ' The screenshot checks out.' : ''} Check your bank and confirm to issue the receipt.`,
      icon: 'rupee',
      color: 'var(--purple-fill)',
      link: `/owner/payments/${p.id}`,
    })
    return { id: String(p.id), autoConfirmed: false }
  })

/* ---------------- Repairs ---------------- */

const CATS = ['plumbing', 'electrical', 'appliance', 'carpentry', 'cleaning', 'other'] as const

export const triagePreview = createServerFn({ method: 'POST' })
  .validator(z.object({ text: z.string().trim().min(4).max(2000) }))
  .handler(async ({ data }) => {
    const { owner } = await requireTenantUnit()
    const ai = await aiTriage(data.text)
    if (ai) return { ...ai, source: 'ai' as const }
    return { ...triageRequest(data.text, owner.fullName), title: '', source: 'rules' as const }
  })

export const addRequest = createServerFn({ method: 'POST' })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new UserError('Describe the problem.')
    const fields = z
      .object({
        text: z.string().trim().min(3, 'Describe the problem.').max(2000),
        category: z.enum(CATS).optional(),
        access: z.enum(['anytime', 'call']).default('call'),
      })
      .parse({ text: input.get('text'), category: input.get('category') || undefined, access: input.get('access') || undefined })
    const photos = input.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0)
    if (photos.length > 6) throw new UserError('Add up to 6 photos.')
    return { ...fields, photos }
  })
  .handler(async ({ data }) => {
    const { profile, unit, property, owner } = await requireTenantUnit()
    const ai = await aiTriage(data.text)
    const rules = triageRequest(data.text, owner.fullName)
    const category: Category = data.category ?? ai?.category ?? rules.category
    const priority: Priority = ai?.priority ?? rules.priority
    const firstLine = data.text.split(/[.!?\n]/)[0].trim()
    const fallbackTitle = firstLine.length > 60 ? `${firstLine.slice(0, 57)}…` : firstLine
    const title = (ai?.title || fallbackTitle).replace(/^./, (c) => c.toUpperCase())
    const tip = ai?.tip ?? rules.tip
    const summary = `Logged as ${CATEGORY_LABEL[category]} · ${priority === 'high' ? 'Urgent' : priority === 'medium' ? 'Medium' : 'Low'}. ${ai?.summary ?? `${first(owner.fullName)} and the caretaker are notified.`}${tip ? ` Tip: ${tip}` : ''}`
    const photoKeys: string[] = []
    for (const f of data.photos) photoKeys.push((await saveFile(unit.id, 'repairs', f, 'image')).key)
    const at = new Date().toISOString()
    const [r] = await db
      .insert(t.repairRequests)
      .values({
        unitId: unit.id,
        tenantId: profile.id,
        title,
        details: data.text,
        category,
        priority,
        aiSummary: ai?.summary ?? undefined,
        photoKeys,
        timeline: [
          { label: 'Reported', at, state: 'done' },
          { label: `Waiting for ${first(owner.fullName)}`, state: 'now' },
          { label: 'Fixed', state: 'next' },
        ],
      })
      .returning()
    await db.insert(t.requestMessages).values([
      { requestId: r.id, fromRole: 'tenant', name: profile.fullName, text: `${data.text}\n\n${data.access === 'anytime' ? 'OK to enter with the caretaker’s key.' : 'Please call before visiting.'}` },
      { requestId: r.id, fromRole: 'ai', name: 'pOS Assist', text: summary },
    ])
    await notify(property.ownerId, {
      title: `${priority === 'high' ? 'Urgent: ' : ''}${title}`,
      text: `${unit.label}, ${property.name} · ${CATEGORY_LABEL[category]}${photoKeys.length ? ` · ${photoKeys.length} photo${photoKeys.length === 1 ? '' : 's'}` : ''}. ${ai?.summary ?? ''}`.trim(),
      icon: 'wrench',
      color: priority === 'high' ? 'var(--red-fill)' : 'var(--orange)',
      link: `/owner/requests/${r.id}`,
    })
    return { id: String(r.id), ownerFirst: first(owner.fullName), caretakerFirst: property.caretakerName ? first(property.caretakerName) : null }
  })

async function myRequest(unitId: number, requestId: string) {
  const [r] = await db
    .select()
    .from(t.repairRequests)
    .where(and(eq(t.repairRequests.id, Number(requestId)), eq(t.repairRequests.unitId, unitId)))
  if (!r) throw new UserError('That request isn’t on your account.')
  return r
}

export const sendMessage = createServerFn({ method: 'POST' })
  .validator(z.object({ requestId: z.string().regex(/^\d+$/), text: z.string().trim().min(1).max(2000) }))
  .handler(async ({ data }) => {
    const { profile, unit, property } = await requireTenantUnit()
    const r = await myRequest(unit.id, data.requestId)
    await db.insert(t.requestMessages).values({ requestId: r.id, fromRole: 'tenant', name: profile.fullName, text: data.text })
    await db.update(t.repairRequests).set({ updatedAt: new Date() }).where(eq(t.repairRequests.id, r.id))
    await notify(property.ownerId, { title: `${first(profile.fullName)} · ${r.title}`, text: data.text.slice(0, 160), icon: 'chat', link: `/owner/requests/${r.id}` })
    return { ok: true }
  })

export const rateRequest = createServerFn({ method: 'POST' })
  .validator(z.object({ requestId: z.string().regex(/^\d+$/), rating: z.number().int().min(1).max(5) }))
  .handler(async ({ data }) => {
    const { unit } = await requireTenantUnit()
    const r = await myRequest(unit.id, data.requestId)
    if (r.status !== 'done') throw new UserError('You can rate a repair once it’s fixed.')
    await db.update(t.repairRequests).set({ rating: data.rating }).where(eq(t.repairRequests.id, r.id))
    return { ok: true }
  })

export const reopenRequest = createServerFn({ method: 'POST' })
  .validator(z.object({ requestId: z.string().regex(/^\d+$/), text: z.string().trim().min(3).max(1000) }))
  .handler(async ({ data }) => {
    const { profile, unit, property } = await requireTenantUnit()
    const r = await myRequest(unit.id, data.requestId)
    const at = new Date().toISOString()
    await db
      .update(t.repairRequests)
      .set({ status: 'open', rating: null, updatedAt: new Date(), timeline: advanceTimeline(r.timeline.map((s) => (s.label === 'Fixed' ? { ...s, label: 'Was marked fixed' } : s)), 'Reopened by you', at) })
      .where(eq(t.repairRequests.id, r.id))
    await db.insert(t.requestMessages).values({ requestId: r.id, fromRole: 'tenant', name: profile.fullName, text: `Still not fixed: ${data.text}` })
    await notify(property.ownerId, { title: `Reopened: ${r.title}`, text: data.text.slice(0, 160), icon: 'alert', color: 'var(--orange)', link: `/owner/requests/${r.id}` })
    return { ok: true }
  })

/** A visit or renewal ask goes to the owner as a notification, and into the request thread when there is one. */
export const askOwner = createServerFn({ method: 'POST' })
  .validator(z.object({ kind: z.enum(['reschedule', 'renewal']), requestId: z.string().regex(/^\d+$/).optional() }))
  .handler(async ({ data }) => {
    const { profile, unit, property } = await requireTenantUnit()
    if (data.kind === 'reschedule' && data.requestId) {
      const r = await myRequest(unit.id, data.requestId)
      const text = 'Could we find another time for the visit? Please suggest a slot.'
      await db.insert(t.requestMessages).values({ requestId: r.id, fromRole: 'tenant', name: profile.fullName, text })
      await notify(property.ownerId, { title: `${first(profile.fullName)} asked to reschedule`, text: `${r.title} · ${unit.label}`, icon: 'calendar', link: `/owner/requests/${r.id}` })
    } else {
      await notify(property.ownerId, {
        title: `${first(profile.fullName)} would like to renew`,
        text: `${unit.label}, ${property.name}: the lease ends on ${unit.leaseEnd}. Update the lease dates when you’ve agreed the terms.`,
        icon: 'fileSignature',
        link: `/owner/units/${unit.id}`,
      })
    }
    return { ok: true }
  })

/* ---------------- Assistant ---------------- */

export const askAssistant = createServerFn({ method: 'POST' })
  .validator(z.object({ history: z.array(z.object({ from: z.enum(['me', 'ai']), text: z.string().max(4000) })).min(1).max(30) }))
  .handler(async ({ data }) => {
    const { profile, unit, property, owner } = await requireTenantUnit()
    const v = await tenantView(profile, unit, property, owner)
    const context = {
      today: v.today,
      tenant: { name: v.tenant.fullName, flat: v.tenant.unitLabel, property: v.tenant.propertyName, address: v.tenant.propertyAddress, since: v.tenant.memberSince },
      owner: { name: v.tenant.owner.name, upiId: v.tenant.owner.upiId },
      caretaker: v.tenant.caretaker ?? null,
      lease: v.lease,
      bills: v.charges.map(({ month, dueDate, amount, paid, pending, balance, status, lines }) => ({ month, dueDate, amount, paid, awaitingOwner: pending, balance, status, lines })),
      payments: v.payments.slice(0, 24).map(({ receiptNo, amount, paidOn, method, app, months, status, onTime }) => ({ receiptNo, amount, paidOn, method, app, months, status, onTime })),
      repairs: v.requests.slice(0, 15).map((r) => ({ title: r.title, status: r.status, priority: r.priority, reported: r.createdAt.slice(0, 10), visit: r.visit ?? null, lastUpdate: r.timeline.find((s) => s.state === 'now')?.label ?? null })),
      electricity: v.meterReadings,
      notices: v.notices.slice(0, 8).map((n) => ({ title: n.title, text: n.text, at: n.at.slice(0, 10) })),
    }
    const ai = await aiAnswer(context, data.history)
    if (ai) return { text: ai, source: 'ai' as const }
    const q = [...data.history].reverse().find((m) => m.from === 'me')?.text ?? ''
    return { text: answer(q, { charges: v.charges, payments: v.payments, lease: v.lease, tenant: v.tenant }), source: 'rules' as const }
  })

/* ---------------- Documents & preferences ---------------- */

export const uploadTenantDocument = createServerFn({ method: 'POST' })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new UserError('Choose a file.')
    const file = formFile(input)
    if (!file) throw new UserError('Choose a file.')
    const title = String(input.get('title') || file.name.replace(/\.[^.]+$/, '')).trim().slice(0, 80) || 'Document'
    return { file, title }
  })
  .handler(async ({ data }) => {
    const { profile, unit, property } = await requireTenantUnit()
    const saved = await saveFile(unit.id, 'docs', data.file, 'doc')
    await db.insert(t.documents).values({ unitId: unit.id, tenantId: profile.id, title: data.title, kind: 'tenant', blobKey: saved.key, contentType: saved.type, size: saved.size, uploadedBy: 'tenant' })
    await notify(property.ownerId, { title: `${first(profile.fullName)} added a document`, text: `${data.title} · ${unit.label}`, icon: 'file', link: `/owner/units/${unit.id}` })
    return { ok: true }
  })

export const refreshBills = createServerFn({ method: 'POST' }).handler(async () => {
  const { unit } = await requireTenantUnit()
  await ensureCharges(unit)
  return { ok: true }
})
