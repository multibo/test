/** Session, onboarding (owner sign-up, tenant invite links), shared preferences and public receipt checks. */
import { createServerFn } from '@tanstack/react-start'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'

import { db, t } from '../../db/index.js'
import { UserError, currentUser, findProfile, requireProfile, requireUser, tenantUnit } from '../server/auth'
import { ensureCharges } from '../server/billing'
import { first } from '../server/helpers'
import { notify } from '../server/notify'
import { vapidKeys } from '../server/push'
import { noticesFor } from '../server/views'
import { monthOf, today } from './format'

export interface SessionProfile {
  id: string
  role: 'owner' | 'tenant'
  fullName: string
  email: string
  phone: string
  upiId: string
  pan: string
  reminders: boolean
  language: 'en' | 'hi'
  unitId: string | null
}
export interface Session {
  user: { id: string; email: string; name: string } | null
  profile: SessionProfile | null
}

export const getSession = createServerFn({ method: 'GET' }).handler(async (): Promise<Session> => {
  const user = await currentUser()
  if (!user) return { user: null, profile: null }
  const p = await findProfile(user.id)
  if (!p) return { user, profile: null }
  const unit = p.role === 'tenant' ? await tenantUnit(p.id) : null
  return {
    user,
    profile: { id: p.id, role: p.role, fullName: p.fullName, email: p.email, phone: p.phone, upiId: p.upiId, pan: p.pan, reminders: p.reminders, language: p.language, unitId: unit ? String(unit.unit.id) : null },
  }
})

const phone = z
  .string()
  .trim()
  .transform((s) => s.replace(/[^\d+]/g, ''))
  .refine((s) => /^(\+91)?[6-9]\d{9}$/.test(s) || /^\+\d{8,15}$/.test(s), 'Enter a 10-digit mobile number.')
  .transform((s) => (s.startsWith('+') ? s : `+91${s.slice(-10)}`))
const name = z.string().trim().min(2, 'Enter your full name.').max(80)
const upi = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{2,64}@[a-z][a-z0-9.-]{1,32}$/, 'Enter a UPI ID like name@okhdfc.')
const pan = z
  .string()
  .trim()
  .toUpperCase()
  .refine((s) => s === '' || /^[A-Z]{5}\d{4}[A-Z]$/.test(s), 'A PAN looks like ABCDE1234F.')

export const becomeOwner = createServerFn({ method: 'POST' })
  .validator(z.object({ fullName: name, phone, upiId: upi, pan }))
  .handler(async ({ data }) => {
    const user = await requireUser()
    if (await findProfile(user.id)) throw new UserError('Your account is already set up.')
    await db.insert(t.profiles).values({ id: user.id, email: user.email, role: 'owner', ...data })
    return { ok: true }
  })

export const getInvite = createServerFn({ method: 'GET' })
  .validator(z.object({ code: z.string().trim().toUpperCase().max(16) }))
  .handler(async ({ data }) => {
    const [row] = await db
      .select({ unit: t.units, property: t.properties, owner: t.profiles })
      .from(t.units)
      .innerJoin(t.properties, eq(t.units.propertyId, t.properties.id))
      .innerJoin(t.profiles, eq(t.properties.ownerId, t.profiles.id))
      .where(eq(t.units.inviteCode, data.code))
    if (!row) return null
    return {
      code: data.code,
      unitLabel: row.unit.label,
      propertyName: row.property.name,
      propertyAddress: row.property.address,
      ownerName: row.owner.fullName,
      rent: row.unit.rent,
      maintenance: row.unit.maintenance,
      taken: !!row.unit.tenantId,
    }
  })

export const joinUnit = createServerFn({ method: 'POST' })
  .validator(z.object({ code: z.string().trim().toUpperCase().min(4).max(16), fullName: name, phone }))
  .handler(async ({ data }) => {
    const user = await requireUser()
    const existing = await findProfile(user.id)
    if (existing?.role === 'owner') throw new UserError('This account is an owner account. Sign out and create a separate tenant account to join a flat.')
    if (existing && (await tenantUnit(existing.id))) throw new UserError('Your account is already linked to a flat. Ask your owner to end that tenancy first.')
    if (existing) await db.update(t.profiles).set({ fullName: data.fullName, phone: data.phone }).where(eq(t.profiles.id, user.id))
    else await db.insert(t.profiles).values({ id: user.id, email: user.email, role: 'tenant', fullName: data.fullName, phone: data.phone })
    // A flat that had a tenant before starts billing the new tenant from this month, not from when it fell empty.
    const [target] = await db.select().from(t.units).where(eq(t.units.inviteCode, data.code))
    const [earlier] = target ? await db.select({ id: t.charges.id }).from(t.charges).where(eq(t.charges.unitId, target.id)).limit(1) : []
    const billingStart = target && earlier && target.billingStart < monthOf() ? monthOf() : target?.billingStart
    const [unit] = await db
      .update(t.units)
      .set({ tenantId: user.id, tenantSince: today(), ...(billingStart ? { billingStart } : {}) })
      .where(and(eq(t.units.inviteCode, data.code), isNull(t.units.tenantId)))
      .returning()
    if (!unit) throw new UserError('This invite link has already been used or has expired. Ask your owner for a new one.')
    await ensureCharges(unit)
    const [property] = await db.select().from(t.properties).where(eq(t.properties.id, unit.propertyId))
    await notify(property.ownerId, {
      title: `${data.fullName} joined ${unit.label}`,
      text: `${first(data.fullName)} accepted your invite for ${unit.label}, ${property.name}. Their bills start from this month.`,
      icon: 'checkCircle',
      color: 'var(--green-fill)',
      link: `/owner/units/${unit.id}`,
    })
    return { ok: true }
  })

export const getNotices = createServerFn({ method: 'GET' }).handler(async () => {
  const { profile } = await requireProfile()
  return noticesFor(profile.id)
})

export const markNoticesRead = createServerFn({ method: 'POST' }).handler(async () => {
  const { profile } = await requireProfile()
  await db.update(t.notices).set({ unread: false }).where(and(eq(t.notices.profileId, profile.id), eq(t.notices.unread, true)))
  return { ok: true }
})

export const setPreferences = createServerFn({ method: 'POST' })
  .validator(z.object({ reminders: z.boolean().optional(), language: z.enum(['en', 'hi']).optional() }))
  .handler(async ({ data }) => {
    const { profile } = await requireProfile()
    if (data.reminders === undefined && data.language === undefined) return { ok: true }
    await db.update(t.profiles).set(data).where(eq(t.profiles.id, profile.id))
    return { ok: true }
  })

/* ---------------- Phone notifications (web push) ---------------- */

export const getPushKey = createServerFn({ method: 'GET' }).handler(async () => {
  await requireProfile()
  return { publicKey: (await vapidKeys()).publicKey }
})

const pushSub = z.object({
  endpoint: z.string().url().max(1000).startsWith('https://'),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
})

export const savePushSubscription = createServerFn({ method: 'POST' })
  .validator(pushSub)
  .handler(async ({ data }) => {
    const { profile } = await requireProfile()
    await db
      .insert(t.pushSubscriptions)
      .values({ profileId: profile.id, endpoint: data.endpoint, p256dh: data.keys.p256dh, auth: data.keys.auth })
      .onConflictDoUpdate({ target: t.pushSubscriptions.endpoint, set: { profileId: profile.id, p256dh: data.keys.p256dh, auth: data.keys.auth } })
    return { ok: true }
  })

export const removePushSubscription = createServerFn({ method: 'POST' })
  .validator(z.object({ endpoint: z.string().max(1000) }))
  .handler(async ({ data }) => {
    const { profile } = await requireProfile()
    await db.delete(t.pushSubscriptions).where(and(eq(t.pushSubscriptions.endpoint, data.endpoint), eq(t.pushSubscriptions.profileId, profile.id)))
    return { ok: true }
  })

/** Public check for a receipt's verification code: anyone holding the receipt (an employer, a bank) can confirm it. */
export const verifyReceipt = createServerFn({ method: 'GET' })
  .validator(z.object({ code: z.string().trim().toUpperCase().max(20) }))
  .handler(async ({ data }) => {
    const [row] = await db
      .select({ payment: t.payments, unit: t.units, property: t.properties, owner: t.profiles })
      .from(t.payments)
      .innerJoin(t.units, eq(t.payments.unitId, t.units.id))
      .innerJoin(t.properties, eq(t.units.propertyId, t.properties.id))
      .innerJoin(t.profiles, eq(t.properties.ownerId, t.profiles.id))
      .where(and(eq(t.payments.verifyCode, data.code), eq(t.payments.status, 'confirmed')))
      .orderBy(desc(t.payments.id))
      .limit(1)
    if (!row) return null
    const tenant = row.payment.tenantId ? await findProfile(row.payment.tenantId) : null
    const initials = (tenant?.fullName ?? '')
      .split(/\s+/)
      .map((w, i) => (i === 0 ? w : `${w[0] ?? ''}.`))
      .join(' ')
    return {
      receiptNo: row.payment.receiptNo ?? '',
      amount: row.payment.amount,
      paidOn: row.payment.paidOn,
      months: [...new Set(row.payment.allocations.map((a) => a.month))],
      method: row.payment.method,
      ownerName: row.owner.fullName,
      tenantName: initials,
      property: `${row.unit.label}, ${row.property.name}`,
      confirmedAt: row.payment.confirmedAt?.toISOString() ?? null,
    }
  })
