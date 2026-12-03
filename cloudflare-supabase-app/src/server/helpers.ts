import { addMonths, dateLabel, money, ordinal, timeLabel } from '../lib/format.js'
import type { RepairRequest } from '../lib/types.js'

type Timeline = RepairRequest['timeline']

/** Moves a request's progress on: the current step becomes done, a new current step is added, "Fixed" stays last. */
export function advanceTimeline(timeline: Timeline, label: string, at: string, final = false): Timeline {
  const kept = timeline
    .filter((s) => s.state !== 'next')
    .filter((s) => !(s.state === 'now' && /^Waiting for/.test(s.label)))
    .map((s) => (s.state === 'now' ? { ...s, state: 'done' as const, at: s.at ?? at } : s))
  if (final) return [...kept, { label, at, state: 'done' }]
  return [...kept, { label, at, state: 'now' }, { label: 'Fixed', state: 'next' }]
}

export function visitLabel(who: string, when: string) {
  return `${who || 'Visit'} booked · ${dateLabel(when, true)}, ${timeLabel(when)}`
}

/** Plain-language clauses generated from the lease terms, so every tenant sees the key rules. */
export function defaultClauses(u: { rent: number; maintenance: number; dueDay: number; lateFeePerDay: number; graceDays: number; escalationPct: number; nextEscalation?: string | null; noticeMonths: number; deposit: number }) {
  const out = [
    {
      title: 'Rent and due date',
      text: `Rent of ${money(u.rent)}${u.maintenance ? ` and maintenance of ${money(u.maintenance)} are` : ' is'} due on the ${ordinal(u.dueDay)} of every month.`,
    },
  ]
  if (u.lateFeePerDay > 0) out.push({ title: 'Late payment', text: `${money(u.lateFeePerDay)} per day after a ${u.graceDays}-day grace period.` })
  if (u.escalationPct > 0)
    out.push({ title: 'Annual increase', text: `Rent increases by ${u.escalationPct}% every year${u.nextEscalation ? `, next on ${dateLabel(u.nextEscalation)}` : ''}.` })
  out.push({ title: 'Notice period', text: `Either side gives ${u.noticeMonths} month${u.noticeMonths === 1 ? '' : 's'} written notice before moving out.` })
  if (u.deposit > 0) out.push({ title: 'Security deposit', text: `${money(u.deposit)}, refunded at move-out after deducting any dues or damage.` })
  return out
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function randomCode(len = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(len))
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
}

export const nextYear = (iso: string) => `${addMonths(iso.slice(0, 7), 12)}${iso.slice(7)}`
export const first = (name: string) => name.trim().split(/\s+/)[0] || name

export const receiptNo = (id: number, paidOn: string) => `RCT-${paidOn.slice(0, 4)}-${String(id).padStart(4, '0')}`
