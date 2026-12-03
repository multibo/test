/**
 * Who is calling, and what they may touch. Every server function goes through these helpers, so access is checked
 * on the server for each call, never trusted from the browser.
 */
import { and, eq } from 'drizzle-orm'

import { db, t } from '../../db/index.js'
import { UserError } from './errors.js'
import { getSupabaseServerClient } from './supabase.js'

export { UserError }

export async function currentUser() {
  const { data, error } = await getSupabaseServerClient().auth.getUser()
  if (error) {
    if (error.name === 'AuthSessionMissingError') return null
    throw error
  }
  const user = data.user
  const name = typeof user?.user_metadata.full_name === 'string' ? user.user_metadata.full_name : ''
  return user ? { id: user.id, email: user.email ?? '', name } : null
}

export async function requireUser() {
  const user = await currentUser()
  if (!user) throw new UserError('Please sign in again.')
  return user
}

export async function findProfile(id: string) {
  const [p] = await db.select().from(t.profiles).where(eq(t.profiles.id, id))
  return p ?? null
}

export async function requireProfile() {
  const user = await requireUser()
  const profile = await findProfile(user.id)
  if (!profile) throw new UserError('Finish setting up your account first.')
  return { user, profile }
}

export async function requireOwner() {
  const ctx = await requireProfile()
  if (ctx.profile.role !== 'owner') throw new UserError('Only owners can do that.')
  return ctx
}

/** The tenant's own flat, with its property and owner. */
export async function requireTenantUnit() {
  const ctx = await requireProfile()
  if (ctx.profile.role !== 'tenant') throw new UserError('Only tenants can do that.')
  const unit = await tenantUnit(ctx.profile.id)
  if (!unit) throw new UserError('Your account isn’t linked to a flat yet. Open the invite link from your owner.')
  return { ...ctx, ...unit }
}

export async function tenantUnit(tenantId: string) {
  const [row] = await db
    .select({ unit: t.units, property: t.properties, owner: t.profiles })
    .from(t.units)
    .innerJoin(t.properties, eq(t.units.propertyId, t.properties.id))
    .innerJoin(t.profiles, eq(t.properties.ownerId, t.profiles.id))
    .where(eq(t.units.tenantId, tenantId))
    .limit(1)
  return row ?? null
}

/** A unit that belongs to this owner, or an error. */
export async function ownerUnit(ownerId: string, unitId: number) {
  const [row] = await db
    .select({ unit: t.units, property: t.properties })
    .from(t.units)
    .innerJoin(t.properties, eq(t.units.propertyId, t.properties.id))
    .where(and(eq(t.units.id, unitId), eq(t.properties.ownerId, ownerId)))
  if (!row) throw new UserError('That flat isn’t in your account.')
  return row
}

/** Can this profile see files and data for the unit? Owners of the property and the current tenant can. */
export async function canAccessUnit(profile: { id: string; role: string }, unitId: number) {
  if (profile.role === 'owner') {
    try {
      await ownerUnit(profile.id, unitId)
      return true
    } catch {
      return false
    }
  }
  const [u] = await db.select({ id: t.units.id }).from(t.units).where(and(eq(t.units.id, unitId), eq(t.units.tenantId, profile.id)))
  return !!u
}
