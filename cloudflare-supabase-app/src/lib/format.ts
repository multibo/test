/** UI language. Formatters default to English so server code (notices, receipts) stays stable. */
export type Lang = 'en' | 'hi'
const locale = (lang: Lang) => (lang === 'hi' ? 'hi-IN' : 'en-IN')

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

export const money = (n: number) => inr.format(n)

/** "December 2026" or "Dec" */
export function monthLabel(ym: string, short = false, lang: Lang = 'en') {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1, 1))
  return d.toLocaleDateString(locale(lang), short ? { month: 'short', timeZone: 'UTC' } : { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export function dateLabel(iso: string, withWeekday = false, lang: Lang = 'en') {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00+05:30` : iso)
  return d.toLocaleDateString(locale(lang), {
    day: 'numeric',
    month: 'short',
    ...(withWeekday ? { weekday: 'short' } : { year: 'numeric' }),
    timeZone: 'Asia/Kolkata',
  })
}

export function timeLabel(iso: string, lang: Lang = 'en') {
  return new Date(iso).toLocaleTimeString(locale(lang), { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
}

/** Today's date in India (YYYY-MM-DD), so server and browser agree on due dates. */
export function today(now = new Date()) {
  return now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

/** YYYY-MM for a date string or today. */
export const monthOf = (iso: string = today()) => iso.slice(0, 7)

/** Adds whole months to a YYYY-MM string. */
export function addMonths(ym: string, n: number) {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** Due date for a month, clamped to the month's length (due day 31 in February is the 28th/29th). */
export function dueDateFor(ym: string, dueDay: number) {
  const [y, m] = ym.split('-').map(Number)
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${ym}-${String(Math.min(Math.max(1, dueDay), last)).padStart(2, '0')}`
}

export function addDays(iso: string, n: number) {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Start of the Indian financial year (1 April) that contains the date. */
export function fyStart(iso: string = today()) {
  const y = Number(iso.slice(0, 4))
  return Number(iso.slice(5, 7)) >= 4 ? `${y}-04-01` : `${y - 1}-04-01`
}

export function fyLabel(iso: string = today(), lang: Lang = 'en') {
  const start = Number(fyStart(iso).slice(0, 4))
  return `${lang === 'hi' ? 'वित्त वर्ष' : 'FY'} ${start}–${String(start + 1).slice(2)}`
}

export function ordinal(n: number, lang: Lang = 'en') {
  if (lang === 'hi') return `${n}`
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`
}

export function daysUntil(iso: string, from = today()) {
  return Math.round((Date.parse(iso.slice(0, 10)) - Date.parse(from)) / 864e5)
}

export function relativeDays(iso: string, lang: Lang = 'en') {
  const d = daysUntil(iso)
  if (lang === 'hi') {
    if (d === 0) return 'आज'
    if (d === 1) return 'कल'
    if (d === -1) return 'बीता कल'
    return d > 1 ? `${d} दिन में` : `${-d} दिन पहले`
  }
  if (d === 0) return 'Today'
  if (d === 1) return 'Tomorrow'
  if (d === -1) return 'Yesterday'
  if (d > 1) return `In ${d} days`
  return `${-d} days ago`
}

/** Greeting in India time, so the server render and the browser agree. */
export function greeting(hour = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' })) % 24, lang: Lang = 'en') {
  if (lang === 'hi') return hour < 12 ? 'सुप्रभात' : hour < 17 ? 'नमस्ते' : 'शुभ संध्या'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export const firstName = (name: string) => name.split(/\s/)[0]

/** UPI deep link that opens any UPI app (GPay, PhonePe, Paytm, BHIM) with the amount filled in. */
export function upiLink(opts: { vpa: string; name: string; amount: number; note: string }) {
  const p = new URLSearchParams({ pa: opts.vpa, pn: opts.name, am: String(opts.amount), cu: 'INR', tn: opts.note })
  return `upi://pay?${p.toString()}`
}

export function waLink(phone: string, text: string) {
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
}
