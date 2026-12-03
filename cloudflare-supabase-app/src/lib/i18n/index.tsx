/**
 * UI translation (English / हिन्दी).
 *
 * - English text is the key: write `t('Pay rent')` or `t('Hi {name}', { name })`. Missing Hindi falls back to English.
 * - Hindi lives in `./hi-*.ts` dictionaries (one per area), merged below. Keys must match the English exactly.
 * - Text that comes from the server already formatted (notices, error messages, AI fallbacks) is translated by
 *   pattern: a key with `{placeholders}` matches any text of that shape, and the captured values are translated too.
 * - The language is kept in the `pos.lang` cookie, so the server renders the right language before hydration, and in
 *   the person's profile (`profiles.language`) so reminders and other server notices use it.
 */
import { createContext, useCallback, useContext, useMemo, useState } from 'react'

import { type Lang, dateLabel, fyLabel, greeting, monthLabel, ordinal, relativeDays, timeLabel } from '../format'
import { common } from './hi-common'
import { owner } from './hi-owner'
import { server } from './hi-server'
import { tenant } from './hi-tenant'

export type { Lang }
export type Vars = Record<string, string | number>

export const LANG_COOKIE = 'pos.lang'
export const LANGUAGES: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
]

// Null prototype, so text like "constructor" never resolves to an Object method.
const HI: Record<string, string> = Object.assign(Object.create(null) as Record<string, string>, server, common, tenant, owner)

/* ---------- month / weekday names inside server text ("Dec", "December 2026", "Mon") ---------- */

let nameMap: [RegExp, string][] | null = null
function hindiNames() {
  if (nameMap) return nameMap
  const pairs: [string, string][] = []
  for (let m = 0; m < 12; m++) {
    const d = new Date(Date.UTC(2026, m, 1))
    for (const month of ['long', 'short'] as const) {
      pairs.push([d.toLocaleDateString('en-IN', { month, timeZone: 'UTC' }), d.toLocaleDateString('hi-IN', { month, timeZone: 'UTC' })])
    }
  }
  for (let i = 0; i < 7; i++) {
    const d = new Date(Date.UTC(2026, 10, 1 + i))
    for (const weekday of ['long', 'short'] as const) {
      pairs.push([d.toLocaleDateString('en-IN', { weekday, timeZone: 'UTC' }), d.toLocaleDateString('hi-IN', { weekday, timeZone: 'UTC' })])
    }
  }
  // Longest first, so "December" wins over "Dec".
  pairs.sort((a, b) => b[0].length - a[0].length)
  nameMap = pairs.filter(([en, hi]) => en !== hi).map(([en, hi]) => [new RegExp(`\\b${en}\\b`, 'g'), hi])
  return nameMap
}
function localizeNames(text: string) {
  let out = text
  for (const [re, hi] of hindiNames()) out = out.replace(re, hi)
  return out
}

/* ---------- pattern keys ---------- */

interface Pattern {
  re: RegExp
  names: string[]
  hi: string
}
let patterns: Pattern[] | null = null
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function compiled() {
  if (patterns) return patterns
  patterns = []
  for (const [en, hi] of Object.entries(HI)) {
    if (!en.includes('{')) continue
    const names: string[] = []
    const src = en
      .split(/(\{\w+\})/)
      .map((part) => {
        const m = /^\{(\w+)\}$/.exec(part)
        if (!m) return escape(part)
        names.push(m[1])
        return '([\\s\\S]+?)'
      })
      .join('')
    patterns.push({ re: new RegExp(`^${src}$`), names, hi })
  }
  // More literal text first: "Rent of {a} is due" beats "{a} is due".
  patterns.sort((a, b) => b.re.source.replace(/\(\[\\s\\S\]\+\?\)/g, '').length - a.re.source.replace(/\(\[\\s\\S\]\+\?\)/g, '').length)
  return patterns
}

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s)

function translateValue(value: string, depth: number): string {
  const exact = HI[value]
  if (exact !== undefined) return exact
  if (depth < 2) {
    const viaPattern = matchPattern(value, depth + 1)
    if (viaPattern !== null) return viaPattern
  }
  return localizeNames(value)
}

function matchPattern(text: string, depth: number): string | null {
  for (const p of compiled()) {
    const m = p.re.exec(text)
    if (!m) continue
    const vars: Vars = {}
    p.names.forEach((n, i) => (vars[n] = translateValue(m[i + 1], depth)))
    return fill(p.hi, vars)
  }
  return null
}

/** Translates English UI text. Works anywhere (server or browser); components use `useI18n().t`. */
export function translate(lang: Lang, text: string, vars?: Vars): string {
  if (lang !== 'hi' || !text) return fill(text, vars)
  const hi = HI[text]
  if (hi !== undefined) return fill(hi, vars)
  if (vars) return fill(text, vars)
  // Server text: a sentence or several. Try the whole text, then sentence by sentence.
  const whole = matchPattern(text, 0)
  if (whole !== null) return whole
  const sentences = text.match(/[^.!?।]+[.!?।]?\s*/g)
  if (sentences && sentences.length > 1) {
    return sentences
      .map((s) => {
        const trimmed = s.trim()
        const tr = HI[trimmed] ?? matchPattern(trimmed, 0)
        return tr === null || tr === undefined ? s : s.replace(trimmed, tr)
      })
      .join('')
  }
  return localizeNames(text)
}

/* ---------- React ---------- */

export function readLangCookie(cookie: string | undefined | null): Lang {
  const m = cookie ? new RegExp(`(?:^|;\\s*)${escape(LANG_COOKIE)}=(\\w+)`).exec(cookie) : null
  return m?.[1] === 'hi' ? 'hi' : 'en'
}
export const hasLangCookie = () => typeof document !== 'undefined' && document.cookie.includes(`${LANG_COOKIE}=`)

function makeFmt(lang: Lang) {
  return {
    month: (ym: string, short = false) => monthLabel(ym, short, lang),
    date: (iso: string, withWeekday = false) => dateLabel(iso, withWeekday, lang),
    time: (iso: string) => timeLabel(iso, lang),
    relDays: (iso: string) => relativeDays(iso, lang),
    greeting: () => greeting(undefined, lang),
    ordinal: (n: number) => ordinal(n, lang),
    fy: (iso?: string) => fyLabel(iso, lang),
  }
}
export type Fmt = ReturnType<typeof makeFmt>

interface I18n {
  lang: Lang
  /** Switches the UI now and remembers it on this device. Save it to the profile with `setPreferences` too. */
  setLang: (lang: Lang) => void
  t: (text: string, vars?: Vars) => string
  fmt: Fmt
}

const Ctx = createContext<I18n>({ lang: 'en', setLang: () => {}, t: (s, v) => fill(s, v), fmt: makeFmt('en') })

export function I18nProvider({ initial, children }: { initial: Lang; children: React.ReactNode }) {
  const [lang, setState] = useState<Lang>(initial)
  const setLang = useCallback((next: Lang) => {
    setState(next)
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`
    document.documentElement.lang = next === 'hi' ? 'hi-IN' : 'en-IN'
  }, [])
  const value = useMemo<I18n>(() => ({ lang, setLang, t: (text, vars) => translate(lang, text, vars), fmt: makeFmt(lang) }), [lang, setLang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useI18n = () => useContext(Ctx)
