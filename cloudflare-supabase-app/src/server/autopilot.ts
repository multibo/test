/**
 * Autopilot: the chores the app does for owners so they don't have to.
 *
 * - Smart payment checks: a tenant's UPI screenshot is read by AI and compared with what they reported. When every
 *   check passes (successful payment, exact amount, paid to this owner, matching UTR never used before) and the
 *   owner has auto-confirm on, the payment is confirmed and the receipt issued instantly. Owners can undo it.
 * - Late fees: the lease's daily late fee is added to overdue bills (capped at 30 days) by the daily job.
 * - Lease renewals: a week before a lease ends, it renews for the same length on the same terms, or on the length and
 *   rent the owner set for the next term from the flat's page (per-flat switch `units.autoRenew`).
 * - Repair follow-ups: unanswered repairs are chased, and tenants are asked whether a visit fixed the problem.
 * - Weekly digest: a Monday summary for owners.
 *
 * Everything an owner might want to know about is written to `autopilot_events`, shown on the Autopilot screen.
 */
import { and, eq, gte, inArray, ne } from 'drizzle-orm'

import { db, t } from '../../db/index.js'
import { type Autopilot, DEFAULT_AUTOPILOT, type PaymentChecks } from '../../db/schema.js'
import { addDays, addMonths, dateLabel, daysUntil, dueDateFor, money, monthLabel, monthOf } from '../lib/format.js'
import type { ShotReading } from './ai.js'
import { lineTotal, shapeCharge, unitCharges } from './billing.js'
import { defaultClauses, first, nextYear } from './helpers.js'
import { getPrivateJson, savePrivateJson } from './files.js'
import { notify } from './notify.js'

type Unit = typeof t.units.$inferSelect
type Profile = typeof t.profiles.$inferSelect

export const LATE_FEE_LABEL = 'Late fee'
export const LATE_FEE_MAX_DAYS = 30

export function autopilotOf(p: Pick<Profile, 'autopilot'> | null | undefined): Autopilot {
  return { ...DEFAULT_AUTOPILOT, ...(p?.autopilot ?? {}) }
}

export async function logEvent(ownerId: string, e: { kind: (typeof t.autopilotEvents.$inferInsert)['kind']; title: string; text?: string; link?: string; amount?: number; dedupeKey?: string }) {
  try {
    await db
      .insert(t.autopilotEvents)
      .values({ ownerId, kind: e.kind, title: e.title, text: e.text ?? '', link: e.link, amount: e.amount, dedupeKey: e.dedupeKey })
      .onConflictDoNothing()
  } catch (err) {
    console.error('Autopilot log failed:', err instanceof Error ? err.message : err)
  }
}

/* ---------------- Payment screenshot checks ---------------- */

/** The AI reading of a screenshot is kept next to the file, so the server (not the browser) decides what it proved. */
const readingKey = (key: string) => `internal/payment-readings/${key.replace(/\//g, '_')}.json`
export const saveReading = (key: string, r: ShotReading | null) => savePrivateJson(readingKey(key), r ?? { none: true })
export async function getReading(key: string): Promise<ShotReading | null> {
  const r = await getPrivateJson<ShotReading & { none?: boolean }>(readingKey(key))
  return r && !r.none ? r : null
}

const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Does the payee on the screenshot look like this owner (any part of their name, or their UPI ID)? */
export function payeeMatches(payee: string, owner: Pick<Profile, 'fullName' | 'upiId'>) {
  const p = letters(payee)
  if (!p) return false
  const upi = owner.upiId.toLowerCase()
  if (upi && (payee.toLowerCase().includes(upi) || p.includes(letters(upi.split('@')[0])))) return true
  return owner.fullName
    .split(/\s+/)
    .map(letters)
    .filter((w) => w.length >= 3)
    .some((w) => p.includes(w))
}

export function checkPayment(reading: ShotReading | null, input: { amount: number; utr?: string; utrUnique: boolean; owner: Pick<Profile, 'fullName' | 'upiId'> }): PaymentChecks {
  const screenshot = !!reading?.isPaymentScreenshot
  const success = screenshot && reading!.status === 'success'
  const amountMatch = screenshot && Math.round(reading!.amount) === input.amount
  const payeeMatch = screenshot && payeeMatches(reading!.payee, input.owner)
  const utrMatch = screenshot && !!input.utr && letters(reading!.utr) === letters(input.utr)
  const utrUnique = !!input.utr && input.utrUnique
  return {
    screenshot,
    success,
    amountMatch,
    payeeMatch,
    utrMatch,
    utrUnique,
    verified: screenshot && success && amountMatch && payeeMatch && utrMatch && utrUnique,
    readAmount: reading?.amount || undefined,
    readPayee: reading?.payee || undefined,
  }
}

/** Has this UTR been used on any payment that wasn't rejected, on any flat? */
export async function utrIsNew(utr: string) {
  const [dupe] = await db
    .select({ id: t.payments.id })
    .from(t.payments)
    .where(and(eq(t.payments.utr, utr), ne(t.payments.status, 'rejected')))
    .limit(1)
  return !dupe
}

/* ---------------- Late fees ---------------- */

/** Adds or raises the late fee on each overdue bill. Never lowers a fee and stops once the rent itself is paid. */
export async function applyLateFees(unit: Unit, now: string) {
  if (unit.lateFeePerDay <= 0 || !unit.tenantId) return []
  const rows = (await unitCharges(unit)).filter((c) => c.month >= unit.billingStart && c.month <= monthOf(now))
  const changed: { chargeId: number; month: string; fee: number; days: number; isNew: boolean }[] = []
  for (const c of rows) {
    const shaped = shapeCharge(c, unit, now)
    if (shaped.status !== 'overdue') continue
    const existing = c.lines.find((l) => l.label === LATE_FEE_LABEL)
    const base = lineTotal(c.lines) - (existing?.amount ?? 0)
    if (base - c.paid - c.pending <= 0) continue
    const days = Math.min(LATE_FEE_MAX_DAYS, daysUntil(now, addDays(c.dueDate, unit.graceDays)))
    if (days <= 0) continue
    const fee = days * unit.lateFeePerDay
    if (existing && existing.amount >= fee) continue
    const lines = [
      ...c.lines.filter((l) => l.label !== LATE_FEE_LABEL),
      { label: LATE_FEE_LABEL, amount: fee, note: `${days} day${days === 1 ? '' : 's'} × ${money(unit.lateFeePerDay)}${days === LATE_FEE_MAX_DAYS ? ' (capped)' : ''}` },
    ]
    await db.update(t.charges).set({ lines }).where(eq(t.charges.id, c.id))
    changed.push({ chargeId: c.id, month: c.month, fee, days, isNew: !existing })
  }
  return changed
}

/* ---------------- Lease renewals ---------------- */

export const RENEW_DAYS_BEFORE = 7

/** Length of the current lease in whole months (11 if the dates are odd). */
export function termMonths(start: string, end: string) {
  const after = addDays(end, 1)
  const months = (Number(after.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + (Number(after.slice(5, 7)) - Number(start.slice(5, 7)))
  return months >= 1 && months <= 60 ? months : 11
}

/** The next term: the owner's chosen length and rent when set, otherwise the same length on the same rent. */
export function renewedTerm(unit: Pick<Unit, 'leaseStart' | 'leaseEnd' | 'rent' | 'renewMonths' | 'renewRent'>) {
  const months = unit.renewMonths && unit.renewMonths >= 1 && unit.renewMonths <= 60 ? unit.renewMonths : termMonths(unit.leaseStart, unit.leaseEnd)
  const start = addDays(unit.leaseEnd, 1)
  const end = addDays(dueDateFor(addMonths(start.slice(0, 7), months), Number(start.slice(8, 10))), -1)
  const rent = unit.renewRent && unit.renewRent > 0 ? unit.renewRent : unit.rent
  return { start, end, months, rent, newRent: rent !== unit.rent }
}

/** Renews the lease (autopilot, or the owner's "Renew now"). The one-off renewal terms are cleared afterwards. */
export async function renewLease(unit: Unit, owner: Profile, tenant: Profile, opts: { manual?: boolean } = {}) {
  const term = renewedTerm(unit)
  const set: Partial<typeof t.units.$inferInsert> = { leaseStart: term.start, leaseEnd: term.end, renewMonths: null, renewRent: null }
  if (term.newRent) {
    set.rent = term.rent
    // A newly agreed rent starts its own year: the next annual increase is a year after the new term starts.
    set.nextEscalation = unit.escalationPct > 0 ? nextYear(term.start) : null
    set.clauses = unit.clauses.map((c) => (c.title === 'Rent and due date' ? defaultClauses({ ...unit, rent: term.rent })[0] : c))
  }
  const [u] = await db
    .update(t.units)
    .set(set)
    .where(and(eq(t.units.id, unit.id), eq(t.units.leaseEnd, unit.leaseEnd)))
    .returning()
  if (!u) return null
  const span = `${dateLabel(term.start)} – ${dateLabel(term.end)}`
  await notify(tenant.id, {
    title: 'Your lease was renewed',
    text: term.newRent
      ? `${unit.label} is renewed for ${term.months} months: ${span}. Rent from ${dateLabel(term.start)} is ${money(term.rent)} a month; other terms stay the same.`
      : `${unit.label} is renewed for ${term.months} months on the same terms: ${span}. Rent bills continue as before.`,
    icon: 'fileSignature',
    color: 'var(--indigo)',
    link: '/lease',
    dedupeKey: `renew:${unit.id}:${unit.leaseEnd}`,
  })
  // The owner doesn't need a notice about a renewal they just did themselves.
  if (!opts.manual)
    await notify(owner.id, {
      title: `${unit.label}: lease renewed automatically`,
      text: `${tenant.fullName}’s lease now runs ${span}${term.newRent ? ` at ${money(term.rent)} a month` : ''}. Change the terms from the flat’s page if anything was agreed differently.`,
      icon: 'fileSignature',
      color: 'var(--indigo)',
      link: `/owner/units/${unit.id}`,
      dedupeKey: `renew:${unit.id}:${unit.leaseEnd}`,
    })
  await logEvent(owner.id, { kind: 'renew', title: `Renewed ${unit.label} for ${term.months} months`, text: `${tenant.fullName} · ${span}${term.newRent ? ` · ${money(term.rent)}/month` : ''}`, link: `/owner/units/${unit.id}`, dedupeKey: `renew:${unit.id}:${unit.leaseEnd}` })
  return u
}

/* ---------------- Repair follow-ups ---------------- */

export async function repairFollowUps(owners: Map<string, Profile>) {
  let sent = 0
  const rows = await db
    .select({ r: t.repairRequests, unit: t.units, property: t.properties })
    .from(t.repairRequests)
    .innerJoin(t.units, eq(t.repairRequests.unitId, t.units.id))
    .innerJoin(t.properties, eq(t.units.propertyId, t.properties.id))
    .where(ne(t.repairRequests.status, 'done'))
  const dayAgo = Date.now() - 864e5
  for (const { r, unit, property } of rows) {
    const owner = owners.get(property.ownerId)
    if (!owner || !autopilotOf(owner).repairFollowUps) continue
    const seen = r.timeline.some((s) => /^Seen by/.test(s.label))
    if (r.status === 'open' && !seen && r.createdAt.getTime() < dayAgo) {
      const key = `repair-unseen:${r.id}`
      const isNew = await notify(owner.id, {
        title: `${r.priority === 'high' ? 'Urgent, still waiting: ' : 'Still waiting: '}${r.title}`,
        text: `${unit.label}, ${property.name} reported this ${dateLabel(r.createdAt.toISOString())}. Open it so your tenant knows you’ve seen it, or book a visit.`,
        icon: 'wrench',
        color: r.priority === 'high' ? 'var(--red-fill)' : 'var(--orange)',
        link: `/owner/requests/${r.id}`,
        dedupeKey: key,
      })
      if (isNew) {
        sent++
        await logEvent(owner.id, { kind: 'repair', title: `Nudged you about “${r.title}”`, text: `${unit.label} · waiting over a day`, link: `/owner/requests/${r.id}`, dedupeKey: key })
      }
    }
    if (r.status === 'in_progress' && r.visitWhen && Date.parse(r.visitWhen) < dayAgo && r.tenantId && r.tenantId === unit.tenantId) {
      const key = `repair-check:${r.id}:${r.visitWhen}`
      const isNew = await notify(r.tenantId, {
        title: `Did the visit fix it? ${r.title}`,
        text: 'Let your owner know: open the request and tell them it’s fixed, or reply if it still needs work.',
        icon: 'wrench',
        color: 'var(--accent-fill)',
        link: `/requests/${r.id}`,
        dedupeKey: key,
      })
      if (isNew) {
        sent++
        await notify(owner.id, {
          title: `Was it fixed? ${r.title}`,
          text: `${r.visitWho || 'The visit'} was booked for ${dateLabel(r.visitWhen, true)}. Mark it fixed so ${unit.label} can rate it.`,
          icon: 'wrench',
          link: `/owner/requests/${r.id}`,
          dedupeKey: key,
        })
        await logEvent(owner.id, { kind: 'repair', title: `Asked about “${r.title}” after the visit`, text: unit.label, link: `/owner/requests/${r.id}`, dedupeKey: key })
      }
    }
  }
  return sent
}

/* ---------------- Weekly digest ---------------- */

/** Monday in India? */
export const isMonday = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay() === 1

export async function weeklyDigest(owner: Profile, now: string, units: Unit[]) {
  if (!autopilotOf(owner).weeklyDigest || !isMonday(now)) return false
  const since = new Date(`${addDays(now, -7)}T00:00:00+05:30`)
  const mine = units.filter((u) => u.tenantId)
  if (!mine.length) return false
  const ids = mine.map((u) => u.id)
  const [payments, events, repairs] = await Promise.all([
    db.select().from(t.payments).where(and(inArray(t.payments.unitId, ids), gte(t.payments.createdAt, since))),
    db.select().from(t.autopilotEvents).where(and(eq(t.autopilotEvents.ownerId, owner.id), gte(t.autopilotEvents.createdAt, since))),
    db.select({ id: t.repairRequests.id }).from(t.repairRequests).where(and(inArray(t.repairRequests.unitId, ids), ne(t.repairRequests.status, 'done'))),
  ])
  const collected = payments.filter((p) => p.status === 'confirmed').reduce((s, p) => s + p.amount, 0)
  const toConfirm = payments.filter((p) => p.status === 'pending').length
  let due = 0
  for (const u of mine) due += (await unitCharges(u)).map((c) => shapeCharge(c, u, now)).filter((c) => !c.advance).reduce((s, c) => s + c.balance, 0)
  const open = repairs.length
  const parts = [`${money(collected)} collected`, due ? `${money(due)} still due` : 'nothing overdue']
  if (toConfirm) parts.push(`${toConfirm} to confirm`)
  if (open) parts.push(`${open} repair${open === 1 ? '' : 's'} open`)
  const did = events.length ? ` Autopilot handled ${events.length} thing${events.length === 1 ? '' : 's'} for you.` : ''
  return notify(owner.id, {
    title: `Your week, ${first(owner.fullName)}`,
    text: `${parts.join(' · ')}.${did}`,
    icon: 'sparkle',
    color: 'var(--purple-fill)',
    link: '/owner/autopilot',
    dedupeKey: `digest:${now}`,
  })
}

export const lateFeeNotice = (month: string, fee: number, rate: number) => ({
  title: `Late fee added to ${monthLabel(month, true)}`,
  text: `${money(rate)} a day from the end of the grace period, as in your lease (${money(fee)} so far, up to ${LATE_FEE_MAX_DAYS} days). Paying now stops it growing.`,
})
