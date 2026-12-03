/**
 * The signed-in owner's dashboard data for every /owner screen. It comes from `getOwnerApp` in the `/owner` layout's
 * loader (one round trip), so screens read it synchronously with `useOwner()`. `useAction` refreshes it after a change.
 */
import { useRouter } from '@tanstack/react-router'
import { createContext, useContext, useMemo } from 'react'

import type { OwnerData } from './owner.functions'

interface OwnerStore extends OwnerData {
  refresh: () => Promise<void>
}
const Ctx = createContext<OwnerStore | null>(null)

export function OwnerStoreProvider({ data, children }: { data: OwnerData; children: React.ReactNode }) {
  const router = useRouter()
  const value = useMemo<OwnerStore>(() => ({ ...data, refresh: () => router.invalidate() }), [data, router])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useOwner() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useOwner must be used inside the /owner layout')
  return s
}
