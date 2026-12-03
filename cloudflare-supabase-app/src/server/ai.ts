/**
 * AI features use the Anthropic API. Every call has a rule-based fallback in
 * src/lib/smart.ts, so a slow or failed model call never blocks a tenant from reporting a repair or a payment.
 */
import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { env } from 'cloudflare:workers'

import type { Category, Priority } from '../lib/types.js'

const MODEL = 'claude-opus-5-5'
let client: Anthropic | null = null
const anthropic = () => (client ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }))

const CATEGORIES = ['plumbing', 'electrical', 'appliance', 'carpentry', 'cleaning', 'other'] as const

async function structured<T>(opts: { system: string; content: Anthropic.ContentBlockParam[]; schema: Record<string, unknown>; parse: z.ZodType<T>; maxTokens?: number }) {
  try {
    const res = await anthropic().messages.create(
      {
        model: MODEL,
        max_tokens: opts.maxTokens ?? 2000,
        system: opts.system,
        output_config: { effort: 'low', format: { type: 'json_schema', schema: opts.schema } },
        messages: [{ role: 'user', content: opts.content }],
      },
      { timeout: 20_000, maxRetries: 1 },
    )
    if (res.stop_reason !== 'end_turn') return null
    const text = res.content.find((b): b is Anthropic.TextBlock => b.type === 'text')?.text
    return text ? opts.parse.parse(JSON.parse(text)) : null
  } catch (e) {
    console.error('AI call failed:', e instanceof Error ? e.message : e)
    return null
  }
}

/* ---------- Repair triage ---------- */

const triageSchema = z.object({
  category: z.enum(CATEGORIES),
  priority: z.enum(['high', 'medium', 'low']),
  title: z.string().max(80),
  summary: z.string().max(400),
  tip: z.string().max(300),
})
export type AiTriage = { category: Category; priority: Priority; title: string; summary: string; tip?: string }

export async function aiTriage(text: string): Promise<AiTriage | null> {
  const r = await structured({
    system:
      'You triage repair requests from tenants in Indian rented flats. The text may be English, Hindi or Hinglish. ' +
      'Pick the category, and the priority: high only for safety risks or loss of an essential service (water, power, gas smell, sparking, flooding, sewage, broken lock on the main door); ' +
      'medium when something important is broken; low for minor issues. Write `title` as a short English title (under 60 characters, sentence case). ' +
      '`summary` is one or two sentences for the owner: the likely cause and which tradesperson is needed. ' +
      '`tip` is one practical, safe thing the tenant can do while waiting, in the language the tenant wrote in, or an empty string. Never suggest electrical or gas work by the tenant.',
    content: [{ type: 'text', text: text.slice(0, 2000) }],
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['category', 'priority', 'title', 'summary', 'tip'],
      properties: {
        category: { type: 'string', enum: [...CATEGORIES] },
        priority: { type: 'string', enum: ['high', 'medium', 'low'] },
        title: { type: 'string' },
        summary: { type: 'string' },
        tip: { type: 'string' },
      },
    },
    parse: triageSchema,
  })
  return r ? { ...r, tip: r.tip || undefined } : null
}

/* ---------- UPI screenshot reading ---------- */

const shotSchema = z.object({
  isPaymentScreenshot: z.boolean(),
  status: z.enum(['success', 'pending', 'failed', 'unknown']),
  utr: z.string(),
  amount: z.number(),
  app: z.string(),
  payee: z.string(),
})
export type ShotReading = z.infer<typeof shotSchema>

const VISION_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const

export async function aiReadScreenshot(data: ArrayBuffer, mediaType: string): Promise<ShotReading | null> {
  const type = mediaType === 'image/jpg' ? 'image/jpeg' : mediaType
  if (!(VISION_TYPES as readonly string[]).includes(type)) return null
  return structured({
    system:
      'You read screenshots of Indian UPI or bank payment confirmations (Google Pay, PhonePe, Paytm, BHIM, bank apps). ' +
      'Extract the UTR / UPI reference number / transaction ID exactly as shown (digits and letters only, no spaces), the amount in rupees as a number, ' +
      'the app name, the payee name and whether the payment succeeded. Use an empty string or 0 for anything not visible. Do not guess numbers.',
    content: [
      { type: 'image', source: { type: 'base64', media_type: type as (typeof VISION_TYPES)[number], data: Buffer.from(data).toString('base64') } },
      { type: 'text', text: 'Read this payment screenshot.' },
    ],
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['isPaymentScreenshot', 'status', 'utr', 'amount', 'app', 'payee'],
      properties: {
        isPaymentScreenshot: { type: 'boolean' },
        status: { type: 'string', enum: ['success', 'pending', 'failed', 'unknown'] },
        utr: { type: 'string' },
        amount: { type: 'number' },
        app: { type: 'string' },
        payee: { type: 'string' },
      },
    },
    parse: shotSchema,
  })
}

/* ---------- Electricity meter photo reading ---------- */

const meterSchema = z.object({
  isMeter: z.boolean(),
  reading: z.number(),
  unit: z.enum(['kWh', 'other', 'unknown']),
  clear: z.boolean(),
})
export type MeterPhotoReading = z.infer<typeof meterSchema>

/** Reads the cumulative kWh figure from a photo of an Indian electricity meter (digital or dial). */
export async function aiReadMeter(data: ArrayBuffer, mediaType: string): Promise<MeterPhotoReading | null> {
  const type = mediaType === 'image/jpg' ? 'image/jpeg' : mediaType
  if (!(VISION_TYPES as readonly string[]).includes(type)) return null
  return structured({
    system:
      'You read photos of electricity meters in Indian homes (digital LCD/LED meters and older dial/cyclometer meters). ' +
      'Return the cumulative energy reading in kWh as a whole number (drop decimals; ignore the red decimal digit on cyclometer meters). ' +
      'Digital meters cycle through screens: use the cumulative kWh screen, not voltage, current, maximum demand (kW/kVA), date or time. ' +
      'Set `unit` to kWh only if the shown value is kWh. Set `clear` false if the digits are blurred, cut off or you are unsure of any digit. ' +
      'Set `isMeter` false if the photo is not an electricity meter. Use 0 for anything not visible. Never guess digits.',
    content: [
      { type: 'image', source: { type: 'base64', media_type: type as (typeof VISION_TYPES)[number], data: Buffer.from(data).toString('base64') } },
      { type: 'text', text: 'Read this electricity meter.' },
    ],
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['isMeter', 'reading', 'unit', 'clear'],
      properties: {
        isMeter: { type: 'boolean' },
        reading: { type: 'number' },
        unit: { type: 'string', enum: ['kWh', 'other', 'unknown'] },
        clear: { type: 'boolean' },
      },
    },
    parse: meterSchema,
  })
}

/* ---------- Tenancy assistant ---------- */

export async function aiAnswer(context: unknown, history: { from: 'me' | 'ai'; text: string }[]): Promise<string | null> {
  const turns = history.slice(-12)
  while (turns.length && turns[0].from !== 'me') turns.shift()
  if (!turns.length) return null
  try {
    const res = await anthropic().messages.create(
      {
        model: MODEL,
        max_tokens: 3000,
        output_config: { effort: 'low' },
        system:
          'You are pOS Assist, a helpful assistant inside a rent app for a tenant in India. Answer questions about their tenancy using only the JSON data below ' +
          '(lease terms, bills, payments, repair requests, notices). Amounts are in Indian rupees; write them like ₹28,000. Dates are YYYY-MM-DD; write them like 5 Dec 2026. ' +
          'Be brief and specific: two to four short sentences of plain text, no markdown, no lists. Reply in the language and script the tenant used (English, Hindi or Hinglish). ' +
          'If the data does not answer the question, say so and suggest asking the owner. For disputes, the owner and the signed agreement have the final word. ' +
          'Point to where things are in the app when useful: Home (pay rent), Payments (receipts and statement), Requests (repairs), More → Lease, More → Documents.\n\n' +
          `<tenancy>\n${JSON.stringify(context)}\n</tenancy>`,
        messages: turns.map((m) => ({ role: m.from === 'me' ? 'user' : 'assistant', content: m.text.slice(0, 2000) })),
      },
      { timeout: 22_000, maxRetries: 1 },
    )
    if (res.stop_reason === 'refusal') return null
    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('')
      .trim()
    return text || null
  } catch (e) {
    console.error('AI answer failed:', e instanceof Error ? e.message : e)
    return null
  }
}
