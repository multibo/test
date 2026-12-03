/** Server functions for owners. Every query is scoped to properties the signed-in owner created. */
import { createServerFn } from '@tanstack/react-start'
import { and, desc, eq, gt, inArray } from 'drizzle-orm'
import { z } from 'zod'

import { db, t } from '../../db/index.js'
import { UserError, currentUser, findProfile, ownerUnit, requireOwner } from '../server/auth'
import { aiReadMeter } from '../server/ai'
import { autopilotOf, renewLease, renewedTerm } from '../server/autopilot'
import { allocate, ensureCharges, lineTotal, setElectricityLine, settleAllocations, unitCharges, unsettlePaid, visibleChargesForOwner } from '../server/billing'
import { saveFile } from '../server/files'
import { advanceTimeline, defaultClauses, first, nextYear, randomCode, receiptNo, visitLabel } from '../server/helpers'
import { notify } from '../server/notify'
import { documentsFor, meterFor, noticesFor, requestsFor, shapeLease, shapePayment } from '../server/views'
import { addDays, addMonths, dateLabel, fyStart, money, monthLabel, monthOf, today } from './format'

const id = z.string().regex(/^\d+$/).transform(Number)
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2026-04-01.')
const ym = z.string().regex(/^\d{4}-\d{2}$/)
const rupees = z.number().int().min(0).max(10_000_000)

/* ---------------- Dashboard ---------------- */

type Profile = typeof t.profiles.$inferSelect

export const getOwnerData = createServerFn({ method: 'GET' }).handler(async () => {
  const { profile } = await requireOwner()
  return ownerView(profile)
})

/** Boot call for the owner screens: where to send people who aren't owners, or the dashboard data. */
export const getOwnerApp = createServerFn({ method: 'GET' }).handler(async () => {
  const user = await currentUser()
  if (!user) return { status: 'signed-out' as const }
  const profile = await findProfile(user.id)
  if (!profile) return { status: 'setup' as const }
  if (profile.role !== 'owner') return { status: 'tenant' as const }
  return { status: 'ok' as const, data: await ownerView(profile) }
})

async function ownerView(profile: Profile) {
  const props = await db.select().from(t.properties).where(eq(t.properties.ownerId, profile.id)).orderBy(t.properties.createdAt)
  const unitRows = props.length ? await db.select().from(t.units).where(inArray(t.units.propertyId, props.map((p) => p.id))).orderBy(t.units.label) : []
  const units = await Promise.all(unitRows.map((u) => ensureCharges(u)))
  const unitIds = units.map((u) => u.id)
  const tenantIds = units.map((u) => u.tenantId).filter((x): x is string => !!x)
  const [tenants, payments, requests, notices, charges, activity] = await Promise.all([
    tenantIds.length ? db.select().from(t.profiles).where(inArray(t.profiles.id, tenantIds)) : [],
    unitIds.length ? db.select().from(t.payments).where(inArray(t.payments.unitId, unitIds)).orderBy(desc(t.payments.paidOn), desc(t.payments.id)).limit(200) : [],
    requestsFor(unitIds),
    noticesFor(profile.id),
    unitIds.length ? db.select().from(t.charges).where(inArray(t.charges.unitId, unitIds)) : [],
    db.select().from(t.autopilotEvents).where(eq(t.autopilotEvents.ownerId, profile.id)).orderBy(desc(t.autopilotEvents.createdAt)).limit(40),
  ])
  const now = today()
  const fy = fyStart(now)
  return {
    owner: { name: profile.fullName, phone: profile.phone, upiId: profile.upiId, pan: profile.pan, email: profile.email, language: profile.language },
    properties: props.map((p) => ({
      id: String(p.id),
      name: p.name,
      address: p.address,
      caretakerName: p.caretakerName,
      caretakerPhone: p.caretakerPhone,
      units: units
        .filter((u) => u.propertyId === p.id)
        .map((u) => {
          const tenant = tenants.find((x) => x.id === u.tenantId)
          const bills = visibleChargesForOwner(charges.filter((c) => c.unitId === u.id), u, now)
          const dueNow = bills.filter((c) => !c.advance)
          return {
            id: String(u.id),
            label: u.label,
            rent: u.rent,
            maintenance: u.maintenance,
            inviteCode: u.inviteCode,
            tenant: tenant ? { name: tenant.fullName, phone: tenant.phone, email: tenant.email, since: u.tenantSince ?? '' } : null,
            outstanding: dueNow.reduce((s, c) => s + c.balance, 0),
            overdue: dueNow.some((c) => c.status === 'overdue'),
            awaiting: dueNow.reduce((s, c) => s + c.pending, 0),
            current: dueNow.find((c) => c.balance > 0 || c.pending > 0) ?? null,
            leaseEnd: u.leaseEnd,
          }
        }),
    })),
    payments: payments.map((p) => ({ ...shapePayment(p), tenantName: tenants.find((x) => x.id === p.tenantId)?.fullName ?? 'Former tenant', unitLabel: unitRows.find((u) => u.id === p.unitId)?.label ?? '' })),
    collectedThisFy: payments.filter((p) => p.status === 'confirmed' && p.paidOn >= fy).reduce((s, p) => s + p.amount, 0),
    collectedThisMonth: payments.filter((p) => p.status === 'confirmed' && p.paidOn.startsWith(monthOf(now))).reduce((s, p) => s + p.amount, 0),
    requests: requests.map((r) => ({ ...r, unitLabel: unitRows.find((u) => String(u.id) === r.unitId)?.label ?? '', tenantName: tenants.find((x) => x.id === unitRows.find((u) => String(u.id) === r.unitId)?.tenantId)?.fullName ?? '' })),
    notices,
    autopilot: autopilotOf(profile),
    activity: activity.map((e) => ({ id: String(e.id), kind: e.kind, title: e.title, text: e.text, link: e.link ?? undefined, amount: e.amount ?? undefined, at: e.createdAt.toISOString() })),
    today: now,
  }
}
export type OwnerData = Awaited<ReturnType<typeof ownerView>>

export const getOwnerUnit = createServerFn({ method: 'GET' })
  .validator(z.object({ unitId: id }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { unit: raw, property } = await ownerUnit(profile.id, data.unitId)
    const unit = await ensureCharges(raw)
    const [tenant] = unit.tenantId ? await db.select().from(t.profiles).where(eq(t.profiles.id, unit.tenantId)) : []
    const [charges, payments, documents, meter] = await Promise.all([
      unitCharges(unit),
      db.select().from(t.payments).where(eq(t.payments.unitId, unit.id)).orderBy(desc(t.payments.paidOn), desc(t.payments.id)).limit(60),
      documentsFor(unit.id),
      meterFor(unit.id),
    ])
    // What autopilot did on this flat: late fees, renewals and reminders link to the flat, auto-confirms to the payment.
    const events = await db
      .select()
      .from(t.autopilotEvents)
      .where(and(eq(t.autopilotEvents.ownerId, profile.id), inArray(t.autopilotEvents.link, [`/owner/units/${unit.id}`, ...payments.map((p) => `/owner/payments/${p.id}`)])))
      .orderBy(desc(t.autopilotEvents.createdAt))
      .limit(12)
    const next = renewedTerm(unit)
    return {
      unit: { id: String(unit.id), label: unit.label, inviteCode: unit.inviteCode, billingStart: unit.billingStart, tenantSince: unit.tenantSince },
      property: { id: String(property.id), name: property.name },
      lease: shapeLease(unit),
      tenant: tenant ? { name: tenant.fullName, phone: tenant.phone, email: tenant.email } : null,
      charges: visibleChargesForOwner(charges, unit, today(), 12),
      payments: payments.map(shapePayment),
      documents,
      meterReadings: meter,
      events: events.map((e) => ({ id: String(e.id), kind: e.kind, title: e.title, text: e.text, link: e.link ?? undefined, amount: e.amount ?? undefined, at: e.createdAt.toISOString() })),
      renewal: {
        /** This flat's own switch, and the owner's autopilot setting (both must be on). */
        autoRenew: unit.autoRenew,
        autopilotOn: autopilotOf(profile).autoRenew,
        months: next.months,
        rent: next.rent,
        start: next.start,
        end: next.end,
        custom: unit.renewMonths != null || unit.renewRent != null,
      },
      today: today(),
    }
  })

/* ---------------- Properties & units ---------------- */

const propertyInput = z.object({
  id: id.optional(),
  name: z.string().trim().min(2, 'Name the building or house.').max(80),
  address: z.string().trim().max(200).default(''),
  caretakerName: z.string().trim().max(80).default(''),
  caretakerPhone: z.string().trim().max(20).default(''),
})

export const saveProperty = createServerFn({ method: 'POST' })
  .validator(propertyInput)
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { id: pid, ...fields } = data
    if (pid) {
      const [p] = await db.update(t.properties).set(fields).where(and(eq(t.properties.id, pid), eq(t.properties.ownerId, profile.id))).returning()
      if (!p) throw new UserError('That property isn’t in your account.')
      return { id: String(p.id) }
    }
    const [p] = await db.insert(t.properties).values({ ...fields, ownerId: profile.id }).returning()
    return { id: String(p.id) }
  })

const unitInput = z
  .object({
    id: id.optional(),
    propertyId: id,
    label: z.string().trim().min(1, 'Name the flat, e.g. Flat 304.').max(60),
    leaseStart: ymd,
    leaseEnd: ymd,
    billingStart: ym,
    rent: rupees.refine((n) => n > 0, 'Enter the monthly rent.'),
    maintenance: rupees.default(0),
    deposit: rupees.default(0),
    depositHeld: rupees.default(0),
    dueDay: z.number().int().min(1).max(28),
    lateFeePerDay: rupees.default(0),
    graceDays: z.number().int().min(0).max(15).default(3),
    escalationPct: z.number().int().min(0).max(25).default(5),
    nextEscalation: ymd.optional().or(z.literal('')),
    noticeMonths: z.number().int().min(0).max(6).default(2),
    lockInEnd: ymd.optional().or(z.literal('')),
    advanceMonthsAllowed: z.number().int().min(0).max(12).default(3),
    electricityRate: z.number().int().min(0).max(50).default(8),
    clauses: z.array(z.object({ title: z.string().trim().min(1).max(80), text: z.string().trim().min(1).max(600) })).max(20).optional(),
  })
  .refine((u) => u.leaseEnd > u.leaseStart, { message: 'The lease must end after it starts.', path: ['leaseEnd'] })

export const saveUnit = createServerFn({ method: 'POST' })
  .validator(unitInput)
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const [property] = await db.select().from(t.properties).where(and(eq(t.properties.id, data.propertyId), eq(t.properties.ownerId, profile.id)))
    if (!property) throw new UserError('That property isn’t in your account.')
    const nextEscalation = data.nextEscalation || (data.escalationPct > 0 ? nextYear(data.leaseStart) : null)
    const fields = {
      ...data,
      nextEscalation,
      lockInEnd: data.lockInEnd || null,
      clauses: data.clauses?.length ? data.clauses : defaultClauses({ ...data, nextEscalation }),
    }
    delete (fields as { id?: number }).id
    if (data.id) {
      await ownerUnit(profile.id, data.id)
      const [u] = await db.update(t.units).set(fields).where(eq(t.units.id, data.id)).returning()
      // Bills nobody has paid yet follow the new rent; paid or reported months keep what was agreed then.
      const open = await db.select().from(t.charges).where(and(eq(t.charges.unitId, u.id), eq(t.charges.paid, 0), eq(t.charges.pending, 0)))
      for (const c of open) {
        if (c.month < monthOf()) continue
        const lines = c.lines.filter((l) => l.label !== 'Rent' && l.label !== 'Maintenance')
        const base = [{ label: 'Rent', amount: u.nextEscalation && c.month >= u.nextEscalation.slice(0, 7) ? Math.round(u.rent * (1 + u.escalationPct / 100)) : u.rent }]
        if (u.maintenance) base.push({ label: 'Maintenance', amount: u.maintenance })
        await db.update(t.charges).set({ lines: [...base, ...lines] }).where(eq(t.charges.id, c.id))
      }
      await db.delete(t.charges).where(and(eq(t.charges.unitId, u.id), eq(t.charges.paid, 0), eq(t.charges.pending, 0), gt(t.charges.month, addMonths(monthOf(), u.advanceMonthsAllowed))))
      await ensureCharges(u)
      if (u.tenantId) await notify(u.tenantId, { title: 'Your lease details were updated', text: `${first(profile.fullName)} updated the lease for ${u.label}. Open More → Lease to see the terms.`, icon: 'fileSignature', link: '/lease' })
      return { id: String(u.id) }
    }
    const [u] = await db
      .insert(t.units)
      .values({ ...fields, inviteCode: randomCode() })
      .returning()
    return { id: String(u.id) }
  })

export const newInviteCode = createServerFn({ method: 'POST' })
  .validator(z.object({ unitId: id }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    await ownerUnit(profile.id, data.unitId)
    const [u] = await db.update(t.units).set({ inviteCode: randomCode() }).where(eq(t.units.id, data.unitId)).returning()
    return { inviteCode: u.inviteCode }
  })

export const endTenancy = createServerFn({ method: 'POST' })
  .validator(z.object({ unitId: id }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { unit } = await ownerUnit(profile.id, data.unitId)
    if (!unit.tenantId) return { ok: true }
    // Future bills nobody has paid are removed; anything with money against it stays on the ledger.
    await db.delete(t.charges).where(and(eq(t.charges.unitId, unit.id), gt(t.charges.month, monthOf()), eq(t.charges.paid, 0), eq(t.charges.pending, 0)))
    await db.update(t.units).set({ tenantId: null, tenantSince: null, inviteCode: randomCode(), billingStart: addMonths(monthOf(), 1) }).where(eq(t.units.id, unit.id))
    await notify(unit.tenantId, { title: 'Your tenancy was closed', text: `${first(profile.fullName)} ended the tenancy for ${unit.label} in pOS. Your past receipts stay on your account.`, icon: 'logout', color: 'var(--gray-text)' })
    return { ok: true }
  })

export const deleteUnit = createServerFn({ method: 'POST' })
  .validator(z.object({ unitId: id }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { unit } = await ownerUnit(profile.id, data.unitId)
    if (unit.tenantId) throw new UserError('End the tenancy before removing this flat.')
    const [paid] = await db.select({ id: t.payments.id }).from(t.payments).where(eq(t.payments.unitId, unit.id)).limit(1)
    if (paid) throw new UserError('This flat has payment history, so it can’t be removed.')
    await db.delete(t.units).where(eq(t.units.id, unit.id))
    return { ok: true }
  })

/** Terms for the next renewal of this flat's lease, set before autopilot renews it. */
export const setRenewal = createServerFn({ method: 'POST' })
  .validator(z.object({ unitId: id, autoRenew: z.boolean(), months: z.number().int().min(1).max(60).nullable(), rent: rupees.refine((n) => n > 0).nullable() }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { unit } = await ownerUnit(profile.id, data.unitId)
    const current = renewedTerm({ ...unit, renewMonths: null, renewRent: null })
    // Only store what differs from "same length, same rent", so later lease edits still carry through.
    const renewMonths = data.months && data.months !== current.months ? data.months : null
    const renewRent = data.rent && data.rent !== unit.rent ? data.rent : null
    await db.update(t.units).set({ autoRenew: data.autoRenew, renewMonths, renewRent }).where(eq(t.units.id, unit.id))
    const next = renewedTerm({ ...unit, renewMonths, renewRent })
    if (unit.tenantId && data.autoRenew && (renewMonths || renewRent) && unit.leaseEnd <= addDays(today(), 60))
      await notify(unit.tenantId, {
        title: 'Your lease renewal terms',
        text: `${first(profile.fullName)} set the next term for ${unit.label}: ${next.months} months from ${dateLabel(next.start)}${next.newRent ? ` at ${money(next.rent)} a month` : ' on the same rent'}. Open More → Lease to see your lease.`,
        icon: 'fileSignature',
        color: 'var(--indigo)',
        link: '/lease',
        dedupeKey: `renew-terms:${unit.id}:${unit.leaseEnd}:${next.months}:${next.rent}`,
      })
    return { ok: true }
  })

/** Renews the lease now on the next term (the owner's terms if set). */
export const renewNow = createServerFn({ method: 'POST' })
  .validator(z.object({ unitId: id }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { unit } = await ownerUnit(profile.id, data.unitId)
    if (!unit.tenantId) throw new UserError('Only a flat with a tenant can be renewed.')
    if (unit.leaseEnd > addDays(today(), 90)) throw new UserError('Leases can be renewed in the last 90 days of the term.')
    const tenant = await findProfile(unit.tenantId)
    if (!tenant) throw new UserError('The tenant’s account wasn’t found.')
    const u = await renewLease(unit, profile, tenant, { manual: true })
    if (!u) throw new UserError('This lease was just changed. Refresh and try again.')
    await ensureCharges(u)
    return { leaseEnd: u.leaseEnd }
  })

/* ---------------- Bills ---------------- */

export const addMeterReading = createServerFn({ method: 'POST' })
  .validator(z.object({ unitId: id, month: ym, units: z.number().int().min(0).max(100_000), reading: z.number().int().min(0).max(100_000_000).optional() }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { unit } = await ownerUnit(profile.id, data.unitId)
    const reading = data.reading ?? null
    await db
      .insert(t.meterReadings)
      .values({ unitId: unit.id, month: data.month, units: data.units, reading })
      .onConflictDoUpdate({ target: [t.meterReadings.unitId, t.meterReadings.month], set: { units: data.units, reading } })
    await setElectricityLine(unit, data.month, data.units)
    if (unit.tenantId && data.units > 0)
      await notify(unit.tenantId, {
        title: `Electricity for ${monthLabel(data.month, true)}: ${money(data.units * unit.electricityRate)}`,
        text: `${data.units} units at ₹${unit.electricityRate} a unit, added to your ${monthLabel(data.month)} bill.`,
        icon: 'zap',
        color: 'var(--teal)',
        link: '/',
      })
    return { ok: true }
  })

/** Reads the kWh figure from a photo of the flat's electricity meter (AI Gateway). The photo isn't stored. */
export const readMeterPhoto = createServerFn({ method: 'POST' })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new UserError('Choose a photo of the meter.')
    const file = input.get('file')
    if (!(file instanceof File) || !file.size) throw new UserError('Choose a photo of the meter.')
    if (file.size > 8 * 1024 * 1024) throw new UserError('That photo is over 8 MB. Try a smaller one.')
    if (!/^image\//.test(file.type)) throw new UserError('Choose a photo (JPG, PNG or WebP).')
    const unitId = Number(input.get('unitId'))
    if (!Number.isInteger(unitId)) throw new UserError('Pick a flat.')
    return { file, unitId }
  })
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    await ownerUnit(profile.id, data.unitId)
    const r = await aiReadMeter(await data.file.arrayBuffer(), data.file.type)
    if (!r) return { ok: false as const, message: 'Couldn’t read that photo right now. Type the reading instead.' }
    if (!r.isMeter) return { ok: false as const, message: 'That doesn’t look like an electricity meter. Try a closer photo of the display.' }
    if (r.unit === 'other' || r.reading <= 0) return { ok: false as const, message: 'Couldn’t find the kWh reading. Show the screen with “kWh” on it and try again.' }
    return { ok: true as const, reading: Math.floor(r.reading), clear: r.clear }
  })

export const addChargeLine = createServerFn({ method: 'POST' })
  .validator(z.object({ unitId: id, month: ym, label: z.string().trim().min(2).max(60), amount: z.number().int().min(-10_000_000).max(10_000_000).refine((n) => n !== 0) }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { unit } = await ownerUnit(profile.id, data.unitId)
    await ensureCharges(unit)
    const [c] = await db.select().from(t.charges).where(and(eq(t.charges.unitId, unit.id), eq(t.charges.month, data.month)))
    if (!c) throw new UserError('There’s no bill for that month yet.')
    const lines = [...c.lines, { label: data.label, amount: data.amount }]
    if (lineTotal(lines) < c.paid + c.pending) throw new UserError('That would make the bill less than what’s already paid.')
    await db.update(t.charges).set({ lines }).where(eq(t.charges.id, c.id))
    if (unit.tenantId)
      await notify(unit.tenantId, { title: `${data.label} added to ${monthLabel(data.month, true)}`, text: `${money(data.amount)} on your ${monthLabel(data.month)} bill.`, icon: 'receipt', link: '/' })
    return { ok: true }
  })

/* ---------------- Payments ---------------- */

async function ownerPayment(ownerId: string, paymentId: number) {
  const [p] = await db.select().from(t.payments).where(eq(t.payments.id, paymentId))
  if (!p) throw new UserError('Payment not found.')
  const { unit, property } = await ownerUnit(ownerId, p.unitId)
  return { p, unit, property }
}

export const getOwnerPayment = createServerFn({ method: 'GET' })
  .validator(z.object({ paymentId: id }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { p, unit, property } = await ownerPayment(profile.id, data.paymentId)
    const [tenant] = p.tenantId ? await db.select().from(t.profiles).where(eq(t.profiles.id, p.tenantId)) : []
    return { payment: shapePayment(p), unitLabel: unit.label, unitId: String(unit.id), propertyName: property.name, tenantName: tenant?.fullName ?? 'Former tenant', tenantPhone: tenant?.phone ?? '' }
  })

async function confirmOne(profile: Profile, p: typeof t.payments.$inferSelect) {
  const [done] = await db
    .update(t.payments)
    .set({ status: 'confirmed', confirmedAt: new Date(), receiptNo: receiptNo(p.id, p.paidOn), verifyCode: randomCode(10) })
    .where(and(eq(t.payments.id, p.id), eq(t.payments.status, 'pending')))
    .returning()
  if (!done) return false
  await settleAllocations(p.allocations, true)
  await notify(p.tenantId, {
    title: 'Payment confirmed',
    text: `${first(profile.fullName)} confirmed ${money(p.amount)} for ${p.allocations.map((a) => monthLabel(a.month, true)).join(', ')}. Receipt ${done.receiptNo} is ready.`,
    icon: 'checkCircle',
    color: 'var(--green-fill)',
    link: `/payments/${p.id}`,
  })
  return true
}

export const confirmPayment = createServerFn({ method: 'POST' })
  .validator(z.object({ paymentId: id }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { p } = await ownerPayment(profile.id, data.paymentId)
    if (p.status !== 'pending') throw new UserError('This payment was already handled.')
    if (!(await confirmOne(profile, p))) throw new UserError('This payment was already handled.')
    return { ok: true }
  })

/** Confirms every waiting payment whose screenshot passed all the smart checks, in one tap. */
export const confirmVerified = createServerFn({ method: 'POST' }).handler(async () => {
  const { profile } = await requireOwner()
  const rows = await db
    .select({ p: t.payments })
    .from(t.payments)
    .innerJoin(t.units, eq(t.payments.unitId, t.units.id))
    .innerJoin(t.properties, eq(t.units.propertyId, t.properties.id))
    .where(and(eq(t.properties.ownerId, profile.id), eq(t.payments.status, 'pending')))
  let confirmed = 0
  for (const { p } of rows) if (p.checks?.verified && (await confirmOne(profile, p))) confirmed++
  return { confirmed }
})

/** Undoes an automatic confirmation: the receipt is withdrawn and the months are due again. */
export const undoAutoConfirm = createServerFn({ method: 'POST' })
  .validator(z.object({ paymentId: id, reason: z.string().trim().max(300).default('') }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { p } = await ownerPayment(profile.id, data.paymentId)
    if (p.status !== 'confirmed' || !p.autoConfirmed) throw new UserError('Only automatically confirmed payments can be undone here.')
    const [done] = await db
      .update(t.payments)
      .set({ status: 'rejected', note: data.reason || 'Not found in the owner’s bank' })
      .where(and(eq(t.payments.id, p.id), eq(t.payments.status, 'confirmed')))
      .returning()
    if (!done) throw new UserError('This payment was already changed.')
    await unsettlePaid(p.allocations)
    await notify(p.tenantId, {
      title: `${first(profile.fullName)} couldn’t find your payment`,
      text: `${money(p.amount)}${p.utr ? ` (UTR ${p.utr})` : ''} isn’t in their bank, so receipt ${p.receiptNo ?? ''} was withdrawn.${data.reason ? ` “${data.reason}”` : ''} Check with ${first(profile.fullName)} before paying again.`,
      icon: 'alert',
      color: 'var(--red-fill)',
      link: `/payments/${p.id}`,
    })
    return { ok: true }
  })

export const setAutopilot = createServerFn({ method: 'POST' })
  .validator(z.object({ autoConfirm: z.boolean(), lateFees: z.boolean(), autoRenew: z.boolean(), repairFollowUps: z.boolean(), weeklyDigest: z.boolean() }).partial())
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const next = { ...autopilotOf(profile), ...data }
    await db.update(t.profiles).set({ autopilot: next }).where(eq(t.profiles.id, profile.id))
    return next
  })

export const rejectPayment = createServerFn({ method: 'POST' })
  .validator(z.object({ paymentId: id, reason: z.string().trim().max(300).default('') }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { p } = await ownerPayment(profile.id, data.paymentId)
    if (p.status !== 'pending') throw new UserError('This payment was already handled.')
    const [done] = await db
      .update(t.payments)
      .set({ status: 'rejected', note: data.reason || null })
      .where(and(eq(t.payments.id, p.id), eq(t.payments.status, 'pending')))
      .returning()
    if (!done) throw new UserError('This payment was already handled.')
    await settleAllocations(p.allocations, false)
    await notify(p.tenantId, {
      title: `${first(profile.fullName)} couldn’t find your payment`,
      text: `${money(p.amount)}${p.utr ? ` (UTR ${p.utr})` : ''} isn’t in their bank yet.${data.reason ? ` “${data.reason}”` : ''} The amount is due again; check with ${first(profile.fullName)} before paying twice.`,
      icon: 'alert',
      color: 'var(--red-fill)',
      link: `/payments/${p.id}`,
    })
    return { ok: true }
  })

export const recordPayment = createServerFn({ method: 'POST' })
  .validator(z.object({ unitId: id, amount: z.number().int().positive().max(10_000_000), method: z.enum(['cash', 'bank', 'upi']), paidOn: ymd, utr: z.string().trim().max(30).optional(), note: z.string().trim().max(200).optional() }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { unit } = await ownerUnit(profile.id, data.unitId)
    await ensureCharges(unit)
    const open = (await unitCharges(unit)).reduce((s, c) => s + Math.max(0, lineTotal(c.lines) - c.paid - c.pending), 0)
    if (data.amount > open) throw new UserError(`That’s more than the ${money(open)} due, including advance months.`)
    const { allocations } = await allocate(unit.id, data.amount, 'oldest', 'paid')
    const [row] = await db
      .insert(t.payments)
      .values({ unitId: unit.id, tenantId: unit.tenantId, amount: data.amount, paidOn: data.paidOn, method: data.method, utr: data.utr || null, note: data.note || null, allocations, status: 'confirmed', confirmedAt: new Date(), onTime: true })
      .returning()
    await db.update(t.payments).set({ receiptNo: receiptNo(row.id, row.paidOn), verifyCode: randomCode(10) }).where(eq(t.payments.id, row.id))
    await notify(unit.tenantId, { title: 'Payment recorded', text: `${first(profile.fullName)} recorded ${money(data.amount)} (${data.method === 'cash' ? 'cash' : data.method === 'bank' ? 'bank transfer' : 'UPI'}). Your receipt is ready.`, icon: 'checkCircle', color: 'var(--green-fill)', link: `/payments/${row.id}` })
    return { id: String(row.id) }
  })

/* ---------------- Repairs ---------------- */

async function ownerRequest(ownerId: string, requestId: number) {
  const [r] = await db.select().from(t.repairRequests).where(eq(t.repairRequests.id, requestId))
  if (!r) throw new UserError('Request not found.')
  const { unit, property } = await ownerUnit(ownerId, r.unitId)
  return { r, unit, property }
}

export const updateRequest = createServerFn({ method: 'POST' })
  .validator(
    z.discriminatedUnion('action', [
      z.object({ action: z.literal('seen'), requestId: id }),
      z.object({ action: z.literal('visit'), requestId: id, when: z.string().min(10).max(40), who: z.string().trim().min(2).max(80) }),
      z.object({ action: z.literal('done'), requestId: id }),
      z.object({ action: z.literal('message'), requestId: id, text: z.string().trim().min(1).max(2000), asStaff: z.boolean().default(false) }),
    ]),
  )
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { r, unit, property } = await ownerRequest(profile.id, data.requestId)
    const at = new Date().toISOString()
    let timeline = r.timeline
    const set: Partial<typeof t.repairRequests.$inferInsert> = { updatedAt: new Date() }
    const seen = timeline.some((s) => /^Seen by/.test(s.label))
    if (!seen && r.status !== 'done') timeline = advanceTimeline(timeline, `Seen by ${first(profile.fullName)}`, at)
    let notice: { title: string; text: string; icon: string } | null = null
    if (data.action === 'visit') {
      const when = new Date(data.when)
      if (Number.isNaN(when.getTime())) throw new UserError('Pick a date and time for the visit.')
      const iso = when.toISOString()
      timeline = advanceTimeline(timeline, visitLabel(data.who, iso), at)
      Object.assign(set, { visitWhen: iso, visitWho: data.who, status: 'in_progress' })
      notice = { title: `Visit booked: ${r.title}`, text: `${data.who} · ${new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}`, icon: 'calendar' }
    } else if (data.action === 'done') {
      timeline = advanceTimeline(timeline, 'Fixed', at, true)
      Object.assign(set, { status: 'done' })
      notice = { title: `Fixed: ${r.title}`, text: 'Marked as fixed. Tap to rate the repair, or reopen it if it’s still not right.', icon: 'checkCircle' }
    } else if (data.action === 'message') {
      const name = data.asStaff && property.caretakerName ? property.caretakerName : profile.fullName
      await db.insert(t.requestMessages).values({ requestId: r.id, fromRole: data.asStaff ? 'staff' : 'owner', name, text: data.text })
      notice = { title: `${first(name)} replied`, text: data.text.slice(0, 160), icon: 'chat' }
    } else if (!seen) {
      notice = { title: `${first(profile.fullName)} has seen your request`, text: r.title, icon: 'wrench' }
    }
    if (r.status === 'open' && data.action !== 'done' && data.action !== 'visit') set.status = 'open'
    await db.update(t.repairRequests).set({ ...set, timeline }).where(eq(t.repairRequests.id, r.id))
    if (notice && r.tenantId && r.tenantId === unit.tenantId) await notify(r.tenantId, { ...notice, link: `/requests/${r.id}` })
    return { ok: true }
  })

/* ---------------- Documents, notices, profile ---------------- */

export const uploadOwnerDocument = createServerFn({ method: 'POST' })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new UserError('Choose a file.')
    const file = input.get('file')
    if (!(file instanceof File) || !file.size) throw new UserError('Choose a file.')
    const unitId = Number(input.get('unitId'))
    if (!Number.isInteger(unitId)) throw new UserError('Pick a flat.')
    const kind = z.enum(['agreement', 'inspection', 'verification', 'other']).catch('other').parse(input.get('kind'))
    const title = String(input.get('title') || file.name.replace(/\.[^.]+$/, '')).trim().slice(0, 80) || 'Document'
    return { file, unitId, kind, title }
  })
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const { unit } = await ownerUnit(profile.id, data.unitId)
    const saved = await saveFile(unit.id, 'docs', data.file, 'doc')
    await db.insert(t.documents).values({ unitId: unit.id, tenantId: unit.tenantId, title: data.title, kind: data.kind, blobKey: saved.key, contentType: saved.type, size: saved.size, uploadedBy: 'owner' })
    if (unit.tenantId) await notify(unit.tenantId, { title: `New document: ${data.title}`, text: `${first(profile.fullName)} shared it with you. Open More → Documents.`, icon: 'file', link: '/documents' })
    return { ok: true }
  })

export const broadcastNotice = createServerFn({ method: 'POST' })
  .validator(z.object({ propertyId: id, title: z.string().trim().min(3).max(100), text: z.string().trim().max(600).default('') }))
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const [property] = await db.select().from(t.properties).where(and(eq(t.properties.id, data.propertyId), eq(t.properties.ownerId, profile.id)))
    if (!property) throw new UserError('That property isn’t in your account.')
    const units = await db.select().from(t.units).where(eq(t.units.propertyId, property.id))
    const tenants = units.map((u) => u.tenantId).filter((x): x is string => !!x)
    for (const tid of tenants) await notify(tid, { title: data.title, text: data.text || property.name, icon: 'bell', color: 'var(--indigo)' })
    return { sent: tenants.length }
  })

export const updateOwnerProfile = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      fullName: z.string().trim().min(2).max(80),
      phone: z.string().trim().min(8).max(20),
      upiId: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{2,64}@[a-z][a-z0-9.-]{1,32}$/, 'Enter a UPI ID like name@okhdfc.'),
      pan: z.string().trim().toUpperCase().refine((s) => s === '' || /^[A-Z]{5}\d{4}[A-Z]$/.test(s), 'A PAN looks like ABCDE1234F.'),
    }),
  )
  .handler(async ({ data }) => {
    const { profile } = await requireOwner()
    const phone = data.phone.replace(/[^\d+]/g, '')
    await db.update(t.profiles).set({ ...data, phone: phone.startsWith('+') ? phone : `+91${phone.slice(-10)}` }).where(eq(t.profiles.id, profile.id))
    return { ok: true }
  })
