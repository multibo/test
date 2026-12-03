/**
 * Web push: every in-app notice also reaches the person's phone when they've turned notifications on.
 * Configure the VAPID key pair as Cloudflare Worker secrets.
 */
import { eq, inArray } from 'drizzle-orm'
import webpush from 'web-push'
import { env } from 'cloudflare:workers'

import { db, t } from '../../db/index.js'

interface Vapid {
  publicKey: string
  privateKey: string
}

export async function vapidKeys(): Promise<Vapid> {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) throw new Error('Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY Worker secrets.')
  return { publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY }
}

export async function pushTo(profileId: string, n: { title: string; text: string; link?: string; tag?: string }) {
  const subs = await db.select().from(t.pushSubscriptions).where(eq(t.pushSubscriptions.profileId, profileId))
  if (!subs.length) return
  const keys = await vapidKeys()
  const payload = JSON.stringify({ title: n.title, body: n.text, link: n.link ?? '/', tag: n.tag })
  const dead: number[] = []
  await Promise.allSettled(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          vapidDetails: { subject: 'mailto:notifications@pos-tenant.app', publicKey: keys.publicKey, privateKey: keys.privateKey },
          TTL: 60 * 60 * 24,
          timeout: 8000,
        })
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        // The browser unsubscribed or the subscription expired.
        if (code === 404 || code === 410) dead.push(s.id)
        else console.error('Push failed:', e instanceof Error ? e.message : e)
      }
    }),
  )
  if (dead.length) await db.delete(t.pushSubscriptions).where(inArray(t.pushSubscriptions.id, dead))
}
