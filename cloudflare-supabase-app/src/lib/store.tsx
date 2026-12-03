/**
 * The signed-in tenant's data for every tenant screen. It comes from `getTenantApp` in the `_tenant` layout's loader
 * (one round trip), so screens read it synchronously. After a change, call a server function and then `refresh()`
 * (or use `useAction`, which refreshes for you) to reload it.
 */
import { useRouter } from '@tanstack/react-router'
import { createContext, useContext, useMemo } from 'react'

import type { TenantView } from '../server/views'

export type TenantData = TenantView

interface Store extends TenantData {
  refresh: () => Promise<void>
}

const Ctx = createContext<Store | null>(null)

export function TenantStoreProvider({ data, children }: { data: TenantData; children: React.ReactNode }) {
  const router = useRouter()
  const value = useMemo<Store>(() => ({ ...data, refresh: () => router.invalidate() }), [data, router])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useTenantStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useTenantStore must be used inside TenantStoreProvider')
  return s
}
