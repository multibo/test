/** Turns database rows into the shapes in src/lib/types.ts that the screens render. */
import { and, asc, desc, eq, inArray, isNull, or } from 'drizzle-orm'

import { db, t } from '../../db/index.js'
import { addMonths, dateLabel, monthOf, today } from '../lib/format.js'
import type { Doc, Lease, MeterReading, Notice, Payment, RepairRequest, Tenant } from '../lib/types.js'
import { ensureCharges, shapeCharge, unitCharges } from './billing.js'
import { fileUrl } from './files.js'

type Unit = typeof t.units.$inferSelect
type Property = typeof t.properties.$inferSelect
type Profile = typeof t.profiles.$inferSelect

export function shapeLease(u: Unit): Lease {
  return {
    id: String(u.id),
    start: u.leaseStart,
    end: u.leaseEnd,
    rent: u.rent,
    maintenance: u.maintenance,
    deposit: u.deposit,
    depositHeld: u.depositHeld,
    dueDay: u.dueDay,
    lateFeePerDay: u.lateFeePerDay,
    graceDays: u.graceDays,
    escalationPct: u.escalationPct,
    nextEscalation: u.nextEscalation ?? '',
    noticeMonths: u.noticeMonths,
    lockInEnd: u.lockInEnd ?? '',
    signed: u.signed,
    advanceMonthsAllowed: u.advanceMonthsAllowed,
    electricityRate: u.electricityRate,
    clauses: u.clauses,
  }
}

export function shapeTenant(me: Profile, u: Unit, p: Property, owner: Profile): Tenant {
  return {
    id: me.id,
    fullName: me.fullName,
    phone: me.phone,
    email: me.email,
    unitLabel: u.label,
    propertyName: p.name,
    propertyAddress: p.address,
    owner: { name: owner.fullName, phone: owner.phone, upiId: owner.upiId, pan: owner.pan },
    caretaker: p.caretakerName ? { name: p.caretakerName, phone: p.caretakerPhone } : undefined,
    memberSince: u.tenantSince ?? u.leaseStart,
    reminders: me.reminders,
    language: me.language,
  }
}

export function shapePayment(p: typeof t.payments.$inferSelect): Payment {
  return {
    id: String(p.id),
    receiptNo: p.receiptNo ?? (p.status === 'rejected' ? 'Not confirmed' : 'Issued once confirmed'),
    verifyCode: p.verifyCode ?? undefined,
    amount: p.amount,
    paidOn: p.paidOn,
    method: p.method,
    app: p.app ?? undefined,
    utr: p.utr ?? undefined,
    months: [...new Set(p.allocations.map((a) => a.month))],
    status: p.status,
    onTime: p.onTime,
    lateFee: p.lateFee ?? undefined,
    note: p.note ?? undefined,
    screenshotUrl: p.screenshotKey ? fileUrl(p.screenshotKey) : undefined,
    unitId: String(p.unitId),
    checks: p.checks ?? undefined,
    autoConfirmed: p.autoConfirmed || undefined,
  }
}

/** Repair requests for the flats. With `tenantId`, only that tenant's own requests (not a previous tenant's). */
export async function requestsFor(unitIds: number[], tenantId?: string): Promise<RepairRequest[]> {
  if (!unitIds.length) return []
  const where = tenantId ? and(inArray(t.repairRequests.unitId, unitIds), eq(t.repairRequests.tenantId, tenantId)) : inArray(t.repairRequests.unitId, unitIds)
  const rows = await db.select().from(t.repairRequests).where(where).orderBy(desc(t.repairRequests.createdAt))
  const msgs = rows.length
    ? await db.select().from(t.requestMessages).where(inArray(t.requestMessages.requestId, rows.map((r) => r.id))).orderBy(asc(t.requestMessages.createdAt))
    : []
  return rows.map((r) => ({
    id: String(r.id),
    unitId: String(r.unitId),
    title: r.title,
    details: r.details,
    category: r.category as RepairRequest['category'],
    priority: r.priority as RepairRequest['priority'],
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    aiSummary: r.aiSummary ?? undefined,
    visit: r.visitWhen ? { when: r.visitWhen, who: r.visitWho ?? '' } : undefined,
    photos: r.photoKeys.length,
    photoUrls: r.photoKeys.map(fileUrl),
    rating: r.rating ?? undefined,
    timeline: r.timeline,
    messages: msgs
      .filter((m) => m.requestId === r.id)
      .map((m) => ({ from: m.fromRole === 'tenant' ? 'me' : m.fromRole, name: m.name, text: m.text, at: m.createdAt.toISOString() }) as RepairRequest['messages'][number]),
  }))
}

export async function noticesFor(profileId: string): Promise<Notice[]> {
  const rows = await db.select().from(t.notices).where(eq(t.notices.profileId, profileId)).orderBy(desc(t.notices.createdAt)).limit(60)
  return rows.map((n) => ({ id: String(n.id), title: n.title, text: n.text, at: n.createdAt.toISOString(), icon: n.icon, color: n.color, unread: n.unread, link: n.link ?? undefined }))
}

/**
 * Files for a flat. For a tenant (`viewer.tenantId`), only files from their own tenancy plus anything the owner added
 * while the flat was empty; the owner sees every file.
 */
export async function documentsFor(unitId: number, viewer: { tenantId?: string } = {}): Promise<Doc[]> {
  const where = viewer.tenantId
    ? and(eq(t.documents.unitId, unitId), or(eq(t.documents.tenantId, viewer.tenantId), isNull(t.documents.tenantId)))
    : eq(t.documents.unitId, unitId)
  const rows = await db.select().from(t.documents).where(where).orderBy(desc(t.documents.createdAt))
  const by = (d: (typeof rows)[number]) => (d.uploadedBy === 'owner' ? (viewer.tenantId ? 'Added by owner' : 'Added by you') : viewer.tenantId ? 'Added by you' : 'Added by tenant')
  return rows.map((d) => ({
    id: String(d.id),
    title: d.title,
    sub: `${by(d)} · ${dateLabel(d.createdAt.toISOString())}`,
    kind: d.kind,
    icon: d.contentType === 'application/pdf' ? 'file' : 'image',
    color: d.kind === 'agreement' ? 'var(--accent-fill)' : d.kind === 'id' ? 'var(--indigo)' : d.kind === 'inspection' ? 'var(--orange)' : 'var(--purple-fill)',
    url: fileUrl(d.blobKey),
    uploadedBy: d.uploadedBy,
  }))
}

export async function meterFor(unitId: number): Promise<MeterReading[]> {
  const rows = await db.select().from(t.meterReadings).where(eq(t.meterReadings.unitId, unitId)).orderBy(desc(t.meterReadings.month)).limit(6)
  return rows.reverse().map((m) => ({ month: m.month, units: m.units, reading: m.reading ?? undefined }))
}

/** Bills worth showing: anything unpaid or awaiting the owner, the latest paid month, and the pay-ahead months. */
export function visibleCharges(rows: (typeof t.charges.$inferSelect)[], unit: Unit) {
  const now = today()
  const shaped = rows.map((c) => shapeCharge(c, unit, now))
  const lastPaid = shaped.filter((c) => c.status === 'paid' && !c.advance).at(-1)
  const cutoff = addMonths(monthOf(now), unit.advanceMonthsAllowed)
  return shaped.filter((c) => c.month <= cutoff && (c.balance > 0 || c.pending > 0 || c === lastPaid || (c.advance && c.status === 'paid')))
}

/** Everything the tenant app needs, in one round trip. */
export async function tenantView(me: Profile, unitRow: Unit, property: Property, owner: Profile) {
  const unit = await ensureCharges(unitRow)
  const [charges, payments, requests, notices, documents, meter] = await Promise.all([
    // Bills from before this tenancy (a previous tenant's) aren't shown to the new tenant.
    unitCharges(unit).then((rows) => rows.filter((c) => c.month >= unit.billingStart)),
    db.select().from(t.payments).where(and(eq(t.payments.unitId, unit.id), eq(t.payments.tenantId, me.id))).orderBy(desc(t.payments.paidOn), desc(t.payments.id)),
    requestsFor([unit.id], me.id),
    noticesFor(me.id),
    documentsFor(unit.id, { tenantId: me.id }),
    meterFor(unit.id),
  ])
  return {
    tenant: shapeTenant(me, unit, property, owner),
    lease: shapeLease(unit),
    charges: visibleCharges(charges, unit),
    payments: payments.map(shapePayment),
    requests,
    notices,
    documents,
    meterReadings: meter,
    today: today(),
  }
}
export type TenantView = Awaited<ReturnType<typeof tenantView>>
