/**
 * Monthly bills. Charges are created lazily (whenever a tenant or owner loads data, and by the daily reminder job),
 * so nothing depends on a cron having run. Each unit gets one charge per month from `billingStart` up to the current
 * month plus however many months the lease lets the tenant pay ahead.
 */
import { and, asc, eq, inArray, isNotNull } from 'drizzle-orm'

import { db, t } from '../../db/index.js'
import { addDays, addMonths, dueDateFor, monthOf, today } from '../lib/format.js'
import type { Charge } from '../lib/types.js'

type Unit = typeof t.units.$inferSelect
type ChargeRow = typeof t.charges.$inferSelect

export const lineTotal = (lines: { amount: number }[]) => lines.reduce((s, l) => s + l.amount, 0)

/** Rent for a month, with the annual increase applied from the next escalation date. */
export function rentFor(unit: Unit, ym: string) {
  if (unit.nextEscalation && ym >= unit.nextEscalation.slice(0, 7)) return Math.round(unit.rent * (1 + unit.escalationPct / 100))
  return unit.rent
}

/** Applies a due annual increase to the unit itself (rent goes up, the next increase moves a year on). */
async function applyEscalation(unit: Unit, now: string): Promise<Unit> {
  let u = unit
  while (u.nextEscalation && u.nextEscalation <= now && u.escalationPct > 0) {
    const rent = Math.round(u.rent * (1 + u.escalationPct / 100))
    const next = `${addMonths(u.nextEscalation.slice(0, 7), 12)}${u.nextEscalation.slice(7)}`
    ;[u] = await db.update(t.units).set({ rent, nextEscalation: next }).where(eq(t.units.id, u.id)).returning()
  }
  return u
}

export function chargeWindow(unit: Unit, now = today()) {
  const first = unit.billingStart
  const last = [addMonths(monthOf(now), unit.advanceMonthsAllowed), monthOf(unit.leaseEnd)].sort()[0]
  return { first, last }
}

/** Makes sure every bill in the window exists. Safe to call repeatedly. */
export async function ensureCharges(input: Unit) {
  if (!input.tenantId) return input
  const now = today()
  const unit = await applyEscalation(input, now)
  const { first, last } = chargeWindow(unit, now)
  if (first > last) return unit
  const existing = await db.select({ month: t.charges.month }).from(t.charges).where(eq(t.charges.unitId, unit.id))
  const have = new Set(existing.map((c) => c.month))
  const rows: (typeof t.charges.$inferInsert)[] = []
  for (let m = first; m <= last; m = addMonths(m, 1)) {
    if (have.has(m)) continue
    const lines = [{ label: 'Rent', amount: rentFor(unit, m) }]
    if (unit.maintenance > 0) lines.push({ label: 'Maintenance', amount: unit.maintenance })
    rows.push({ unitId: unit.id, month: m, dueDate: dueDateFor(m, unit.dueDay), lines })
    if (rows.length > 36) break
  }
  if (rows.length) await db.insert(t.charges).values(rows).onConflictDoNothing()
  return unit
}

export function shapeCharge(c: ChargeRow, unit: Pick<Unit, 'graceDays'>, now = today()): Charge {
  const amount = lineTotal(c.lines)
  const balance = Math.max(0, amount - c.paid - c.pending)
  const advance = c.month > monthOf(now)
  const status: Charge['status'] =
    c.paid >= amount
      ? 'paid'
      : balance === 0
        ? 'pending'
        : advance
          ? 'upcoming'
          : now > addDays(c.dueDate, unit.graceDays)
            ? 'overdue'
            : c.paid > 0 || c.pending > 0
              ? 'partial'
              : 'due'
  return { id: String(c.id), month: c.month, dueDate: c.dueDate, amount, paid: c.paid, pending: c.pending, balance, status, advance, lines: c.lines }
}

export async function unitCharges(unit: Unit) {
  const rows = await db.select().from(t.charges).where(eq(t.charges.unitId, unit.id)).orderBy(asc(t.charges.month))
  return rows
}

/**
 * Spreads an amount over charges, oldest first. Returns the allocation, or throws when the charges can't take it.
 * `field` is where the money goes: 'pending' when a tenant reports a payment, 'paid' when the owner records one.
 */
export async function allocate(unitId: number, amount: number, chargeIds: number[] | 'oldest', field: 'pending' | 'paid') {
  const rows = await db
    .select()
    .from(t.charges)
    .where(chargeIds === 'oldest' ? eq(t.charges.unitId, unitId) : and(eq(t.charges.unitId, unitId), inArray(t.charges.id, chargeIds.length ? chargeIds : [-1])))
    .orderBy(asc(t.charges.month))
  let left = amount
  const allocations: { chargeId: number; month: string; amount: number }[] = []
  for (const c of rows) {
    if (left <= 0) break
    const open = lineTotal(c.lines) - c.paid - c.pending
    if (open <= 0) continue
    const take = Math.min(open, left)
    left -= take
    allocations.push({ chargeId: c.id, month: c.month, amount: take })
  }
  if (!allocations.length) throw new Error('Nothing is due on those months.')
  for (const a of allocations) {
    const c = rows.find((r) => r.id === a.chargeId)!
    await db
      .update(t.charges)
      .set(field === 'pending' ? { pending: c.pending + a.amount } : { paid: c.paid + a.amount })
      .where(eq(t.charges.id, c.id))
  }
  return { allocations, unallocated: left }
}

/** Moves a reported payment from "pending" to "paid" (confirm) or back to unpaid (reject). */
export async function settleAllocations(allocations: { chargeId: number; amount: number }[], confirm: boolean) {
  for (const a of allocations) {
    const [c] = await db.select().from(t.charges).where(eq(t.charges.id, a.chargeId))
    if (!c) continue
    const pending = Math.max(0, c.pending - a.amount)
    await db
      .update(t.charges)
      .set(confirm ? { pending, paid: c.paid + a.amount } : { pending })
      .where(eq(t.charges.id, c.id))
  }
}

/** Takes a confirmed payment back off its bills (an owner undoing an automatic confirmation). */
export async function unsettlePaid(allocations: { chargeId: number; amount: number }[]) {
  for (const a of allocations) {
    const [c] = await db.select().from(t.charges).where(eq(t.charges.id, a.chargeId))
    if (!c) continue
    await db
      .update(t.charges)
      .set({ paid: Math.max(0, c.paid - a.amount) })
      .where(eq(t.charges.id, c.id))
  }
}

/** Adds or replaces the electricity line on a month's bill. */
export async function setElectricityLine(unit: Unit, month: string, units: number) {
  await ensureCharges(unit)
  let [c] = await db.select().from(t.charges).where(and(eq(t.charges.unitId, unit.id), eq(t.charges.month, month)))
  if (!c) {
    ;[c] = await db
      .insert(t.charges)
      .values({ unitId: unit.id, month, dueDate: dueDateFor(month, unit.dueDay), lines: [{ label: 'Rent', amount: rentFor(unit, month) }, ...(unit.maintenance ? [{ label: 'Maintenance', amount: unit.maintenance }] : [])] })
      .returning()
  }
  const lines = c.lines.filter((l) => !/^Electricity/.test(l.label))
  if (units > 0) lines.push({ label: `Electricity · ${units} units`, amount: units * unit.electricityRate, note: `Billed at ₹${unit.electricityRate} a unit` })
  await db.update(t.charges).set({ lines }).where(eq(t.charges.id, c.id))
}

export async function occupiedUnits() {
  return db.select().from(t.units).where(isNotNull(t.units.tenantId))
}

/** For owners: every open bill, plus the last few months for context. */
export function visibleChargesForOwner(rows: ChargeRow[], unit: Unit, now = today(), recent = 3) {
  const cutoff = addMonths(monthOf(now), unit.advanceMonthsAllowed)
  const from = addMonths(monthOf(now), -recent)
  return rows
    .filter((c) => c.month <= cutoff)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((c) => shapeCharge(c, unit, now))
    .filter((c) => c.balance > 0 || c.pending > 0 || c.month >= from)
}
