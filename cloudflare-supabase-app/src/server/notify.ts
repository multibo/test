import { db, t } from '../../db/index.js'
import { pushTo } from './push.js'

export interface NoticeInput {
  title: string
  text: string
  icon?: string
  color?: string
  link?: string
  dedupeKey?: string
}

/**
 * In-app notifications, also pushed to the person's phone if they turned notifications on.
 * With a dedupe key, the same notice is only ever sent once to a person. Returns whether a new notice was created.
 */
export async function notify(profileId: string | null | undefined, n: NoticeInput) {
  if (!profileId) return false
  const rows = await db
    .insert(t.notices)
    .values({ profileId, title: n.title, text: n.text, icon: n.icon ?? 'bell', color: n.color ?? 'var(--accent-fill)', link: n.link, dedupeKey: n.dedupeKey })
    .onConflictDoNothing()
    .returning({ id: t.notices.id })
  if (!rows.length) return false
  try {
    await pushTo(profileId, { title: n.title, text: n.text, link: n.link, tag: n.dedupeKey })
  } catch (e) {
    console.error('Push skipped:', e instanceof Error ? e.message : e)
  }
  return true
}
