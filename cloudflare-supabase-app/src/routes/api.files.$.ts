/**
 * GET /api/files/<key>: streams a private file (payment screenshot, repair photo, document) from Supabase Storage.
 * The property's owner can open every file for their flats. A tenant can open only files from their own tenancy:
 * their payment screenshots, their repair photos, and documents shared with them. Everyone else gets a 404 so keys
 * can't be probed.
 */
import { createFileRoute } from '@tanstack/react-router'
import { and, eq, isNull, or, sql } from 'drizzle-orm'

import { db, t } from '../../db/index.js'
import { canAccessUnit, currentUser, findProfile } from '../server/auth'
import { getPrivateFile, unitIdFromKey } from '../server/files'

const KEY = /^u\d+\/(payments|repairs|docs)\/[0-9a-f-]{36}$/

const noStore = { 'Cache-Control': 'private, no-store' }
const notFound = () => new Response('Not found', { status: 404, headers: noStore })

async function tenantOwnsFile(tenantId: string, key: string) {
  const folder = key.split('/')[1]
  if (folder === 'payments') {
    const [p] = await db.select({ id: t.payments.id }).from(t.payments).where(and(eq(t.payments.screenshotKey, key), eq(t.payments.tenantId, tenantId))).limit(1)
    return !!p
  }
  if (folder === 'repairs') {
    const [r] = await db
      .select({ id: t.repairRequests.id })
      .from(t.repairRequests)
      .where(and(eq(t.repairRequests.tenantId, tenantId), sql`${t.repairRequests.photoKeys} @> ${JSON.stringify([key])}::jsonb`))
      .limit(1)
    return !!r
  }
  const [d] = await db
    .select({ id: t.documents.id })
    .from(t.documents)
    .where(and(eq(t.documents.blobKey, key), or(eq(t.documents.tenantId, tenantId), isNull(t.documents.tenantId))))
    .limit(1)
  return !!d
}

async function serve(splat: string | undefined, head: boolean) {
  const key = splat ?? ''
  if (!KEY.test(key)) return notFound()
  const user = await currentUser()
  if (!user) return new Response('Sign in to open this file', { status: 401, headers: noStore })
  const profile = await findProfile(user.id)
  const unitId = unitIdFromKey(key)
  if (!profile || unitId === null || !(await canAccessUnit(profile, unitId))) return notFound()
  if (profile.role === 'tenant' && !(await tenantOwnsFile(profile.id, key))) return notFound()
  const file = await getPrivateFile(key, !head)
  if (!file) return notFound()
  const type = file.type
  const rawName = file.name
  const name = rawName.replace(/[^\w.\- ]+/g, '_').slice(0, 100) || 'file'
  const headers = {
    'Content-Type': type,
    'Cache-Control': 'private, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': `inline; filename="${name}"`,
    // Browsers refuse to show PDFs inside a sandboxed page, so the sandbox applies to images only.
    'Content-Security-Policy': type === 'application/pdf' ? "default-src 'none'; object-src 'self'" : "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
  }
  if (!head && !file.data) throw new Error('Supabase Storage returned no body for a file download.')
  return new Response(file.data?.stream() ?? null, { status: 200, headers })
}

export const Route = createFileRoute('/api/files/$')({
  server: {
    handlers: {
      GET: async ({ params }) => serve(params._splat, false),
      HEAD: async ({ params }) => serve(params._splat, true),
    },
  },
})
