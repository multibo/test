/**
 * Rule-based "smart" helpers. They give instant feedback in the browser (live triage while typing, home insights)
 * and are the fallback when an AI Gateway call in src/server/ai.ts is slow or fails.
 */
import type { Category, Charge, Lease, MeterReading, Payment, Priority, Tenant } from './types'
import { addDays, daysUntil, dateLabel, fyLabel, money, monthLabel } from './format'

const CATEGORY_WORDS: [Category, RegExp][] = [
  ['plumbing', /leak|tap|sink|pipe|drain|flush|toilet|water|geyser|shower|tank/i],
  ['electrical', /light|switch|socket|power|fan|wire|mcb|spark|bulb|inverter/i],
  ['appliance', /\bac\b|fridge|washing|machine|tv|microwave|cool|chimney|purifier|ro\b/i],
  ['carpentry', /door|lock|window|hinge|wardrobe|cabinet|drawer|bed|furniture/i],
  ['cleaning', /pest|cockroach|clean|dust|termite|ants|mosquito|garbage/i],
]
const URGENT = /flood|spark|fire|smoke|gas|no water|no power|burst|shock|sewage|locked out|break[- ]?in/i
const MEDIUM = /not working|broken|leak|not cooling|stopped|noisy|smell/i

export function triageRequest(text: string, ownerName = 'Your owner'): { category: Category; priority: Priority; summary: string; tip?: string } {
  const category = CATEGORY_WORDS.find(([, re]) => re.test(text))?.[0] ?? 'other'
  const priority: Priority = URGENT.test(text) ? 'high' : MEDIUM.test(text) ? 'medium' : 'low'
  const tips: Partial<Record<Category, string>> = {
    plumbing: 'Close the small valve under the fixture and keep a bucket underneath until the plumber arrives.',
    electrical: 'Switch off the MCB for that room and avoid touching exposed wires.',
    appliance: 'Unplug it for a few minutes and clean any filter; note the model number for the technician.',
    carpentry: 'A few drops of oil on hinges or the lock often helps until a carpenter visits.',
    cleaning: 'Keep food sealed and note where you see the pests most.',
  }
  const label = CATEGORY_LABEL[category]
  return {
    category,
    priority,
    summary: `Logged as ${label} · ${priority === 'high' ? 'Urgent' : priority === 'medium' ? 'Medium' : 'Low'}. ${ownerName.split(' ')[0]} and the caretaker are notified.`,
    tip: tips[category],
  }
}

export const CATEGORY_LABEL: Record<Category, string> = {
  plumbing: 'Plumbing',
  electrical: 'Electrical',
  appliance: 'Appliance',
  carpentry: 'Carpentry',
  cleaning: 'Cleaning & pests',
  other: 'Other',
}
export const CATEGORY_ICON: Record<Category, { icon: string; color: string }> = {
  plumbing: { icon: 'droplet', color: 'var(--teal)' },
  electrical: { icon: 'zap', color: 'var(--orange)' },
  appliance: { icon: 'wind', color: 'var(--accent-fill)' },
  carpentry: { icon: 'hammer', color: 'var(--brown)' },
  cleaning: { icon: 'brush', color: 'var(--green-fill)' },
  other: { icon: 'wrench', color: 'var(--gray-text)' },
}

export function onTimeStreak(payments: Payment[]) {
  let n = 0
  for (const p of payments.filter((p) => p.status === 'confirmed')) {
    if (!p.onTime) break
    n++
  }
  return n
}

export interface Insight {
  id: string
  icon: string
  tone: string
  title: string
  text: string
}

/** Smart nudges on the home screen. */
export function tenantInsights(charges: Charge[], payments: Payment[], lease: Lease, meterReadings: MeterReading[]): Insight[] {
  const out: Insight[] = []
  const due = charges.find((c) => c.balance > 0 && !c.advance)
  if (due) {
    const d = daysUntil(due.dueDate)
    const fee = lease.lateFeePerDay
    if (d >= 0 && d <= 5)
      out.push({
        id: 'due',
        icon: 'calendar',
        tone: 'var(--orange)',
        title: d === 0 ? 'Rent is due today' : `Rent is due in ${d} day${d === 1 ? '' : 's'}`,
        text: fee > 0 ? `Paying by ${dateLabel(addDays(due.dueDate, lease.graceDays), true)} avoids the ${money(fee)}/day late fee.` : `Pay from any UPI app and your receipt arrives here once it’s confirmed.`,
      })
  }
  const fee = charges.find((c) => c.balance > 0 && c.lines.some((l) => l.label === 'Late fee'))
  if (fee && lease.lateFeePerDay > 0) {
    const line = fee.lines.find((l) => l.label === 'Late fee')!
    out.unshift({
      id: 'latefee',
      icon: 'alert',
      tone: 'var(--red-fill)',
      title: `Late fee is ${money(line.amount)} and growing`,
      text: `${money(lease.lateFeePerDay)} a day is added to your ${monthLabel(fee.month, true)} bill until it’s paid. Paying ${money(fee.balance)} now stops it.`,
    })
  }
  const last = meterReadings.at(-1)
  const prev = meterReadings.at(-2)
  const avg = meterReadings.length > 1 ? Math.round(meterReadings.slice(0, -1).reduce((s, m) => s + m.units, 0) / (meterReadings.length - 1)) : 0
  if (last && prev && prev.units > 0 && last.units > prev.units)
    out.push({
      id: 'power',
      icon: 'zap',
      tone: 'var(--teal)',
      title: `Electricity up ${Math.round(((last.units - prev.units) / prev.units) * 100)}% this month`,
      text: `${last.units} units vs ${prev.units} in ${monthLabel(prev.month, true)}. Your ${meterReadings.length - 1}-month average is ${avg} units.`,
    })
  const streak = onTimeStreak(payments)
  if (streak >= 2)
    out.push({
      id: 'streak',
      icon: 'star',
      tone: 'var(--green-fill)',
      title: `${streak} months paid on time`,
      text: 'Your on-time record is shared on your rent statement, which helps with future rentals.',
    })
  return out
}

/** Rule-based answers from the tenant's own data, used when the AI assistant is unavailable. */
export function answer(question: string, ctx: { charges: Charge[]; payments: Payment[]; lease: Lease; tenant: Tenant }): string {
  const { lease, tenant } = ctx
  const owner = tenant.owner.name.split(' ')[0]
  const q = question.toLowerCase()
  const due = ctx.charges.find((c) => c.balance > 0 && !c.advance)
  if (/due|next rent|when.*pay|how much.*(owe|pay)/.test(q))
    return due
      ? `Your ${monthLabel(due.month)} bill of ${money(due.balance)} is due on ${dateLabel(due.dueDate)}. That's ${due.lines.map((l) => `${l.label} ${money(l.amount)}`).join(', ')}. You can pay from the Home tab with any UPI app.`
      : 'Nothing is due right now. You can still pay ahead from the Home tab.'
  if (/deposit|refund|move out|settle/.test(q))
    return `${owner} holds ${money(lease.depositHeld)} as your security deposit. If you move out with no dues or damage, the full amount comes back. Unpaid rent or repair costs from the move-out inspection are deducted first.`
  if (/hra|receipt|tax|income/.test(q))
    return `You have ${ctx.payments.filter((p) => p.status === 'confirmed').length} confirmed rent receipts. Open Payments → "Rent statement ${fyLabel()}" to save them as one PDF for your HRA claim.`
  if (/higher|more this month|why.*(increase|extra)|electric/.test(q)) {
    const el = due?.lines.find((l) => /electric/i.test(l.label))
    return el ? `This month includes ${el.label} (${money(el.amount)}) at ₹${lease.electricityRate} a unit, on top of rent and maintenance.` : 'This month has no extra charges beyond rent and maintenance.'
  }
  if (/late fee|penalty|fine/.test(q)) {
    const line = ctx.charges.flatMap((c) => c.lines).find((l) => l.label === 'Late fee')
    return lease.lateFeePerDay > 0
      ? `Your lease has a late fee of ${money(lease.lateFeePerDay)} a day after a ${lease.graceDays}-day grace period, for up to 30 days.${line ? ` Right now it's ${money(line.amount)}; paying the bill stops it growing.` : ' You have no late fee right now.'}`
      : 'Your lease has no late fee.'
  }
  if (/renew|extend|lease end/.test(q))
    return `Your lease runs until ${dateLabel(lease.end)}. ${owner} can renew it on the same terms; you'll get a notice 30 days before it ends. To ask for a renewal, open More → Lease.`
  if (/notice|vacate|leave|terminate/.test(q))
    return `Your lease needs ${lease.noticeMonths} months written notice${lease.lockInEnd ? `, and the lock-in ends on ${dateLabel(lease.lockInEnd)}` : ''}. Open More → Lease → Send notice to message ${owner}.`
  if (/increase|hike|escalat/.test(q))
    return lease.nextEscalation
      ? `Your rent goes up ${lease.escalationPct}% on ${dateLabel(lease.nextEscalation)}, to ${money(Math.round(lease.rent * (1 + lease.escalationPct / 100)))}.`
      : 'Your lease has no scheduled rent increase.'
  return `I can help with rent, payments, receipts, your lease and repair requests. Try asking "When is my next rent due?" or "How much deposit will I get back?"`
}

export const assistantIdeas = ['When is my next rent due?', 'Is there a late fee?', 'How much deposit will I get back?', 'Can I get my HRA receipts?', 'Why is this month higher?', 'How do I give notice?']
