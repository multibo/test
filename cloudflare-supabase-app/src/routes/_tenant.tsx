import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'

import { TabBar, type Tab } from '@/components/shell'
import { TenantStoreProvider } from '@/lib/store'
import { getTenantApp } from '@/lib/tenant.functions'

/**
 * Every tenant screen sits under this pathless layout. Its loader checks who is signed in on the server and loads
 * the tenant's whole tenancy in one call; people who aren't a linked tenant are sent to sign-in, set-up or the
 * owner app.
 */
export const Route = createFileRoute('/_tenant')({
  loader: async () => {
    const r = await getTenantApp()
    if (r.status === 'signed-out') throw redirect({ to: '/welcome' })
    if (r.status === 'setup') throw redirect({ to: '/welcome', search: { step: 'setup' } })
    if (r.status === 'owner') throw redirect({ to: '/owner' })
    return r.data
  },
  staleTime: 15_000,
  component: TenantLayout,
})

/** Full-screen flows without the tab bar: the new-request form and request threads (they have a composer). */
const HIDDEN_ON = [/^\/requests\/.+/]

function TenantLayout() {
  const data = Route.useLoaderData()
  const open = data.requests.filter((r) => r.status !== 'done').length
  const pending = data.payments.filter((p) => p.status === 'pending').length
  const tabs: Tab[] = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/payments', label: 'Payments', icon: 'receipt', badge: pending },
    { to: '/requests', label: 'Requests', icon: 'wrench', badge: open },
    { to: '/assistant', label: 'Assist', icon: 'sparkle' },
    { to: '/more', label: 'More', icon: 'more' },
  ]
  return (
    <TenantStoreProvider data={data}>
      <Outlet />
      <TabBar tabs={tabs} hiddenOn={HIDDEN_ON} app="Tenant" />
    </TenantStoreProvider>
  )
}
