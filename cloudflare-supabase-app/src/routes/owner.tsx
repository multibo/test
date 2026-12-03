import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { useEffect } from 'react'

import { TabBar, type Tab } from '@/components/shell'
import { hasLangCookie, useI18n } from '@/lib/i18n'
import { getOwnerApp } from '@/lib/owner.functions'
import { OwnerStoreProvider } from '@/lib/owner-store'

/**
 * Owner app layout (/owner/*). The loader checks on the server that the caller is an owner and loads the dashboard
 * data (properties, flats, payments, repairs, notices) once; child screens read it with `useOwner()` from src/lib/owner-store.tsx.
 */
export const Route = createFileRoute('/owner')({
  loader: async () => {
    const r = await getOwnerApp()
    if (r.status === 'signed-out') throw redirect({ to: '/welcome' })
    if (r.status === 'setup') throw redirect({ to: '/welcome', search: { step: 'setup' } })
    if (r.status === 'tenant') throw redirect({ to: '/' })
    return r.data
  },
  staleTime: 15_000,
  head: () => ({ meta: [{ title: 'pOS Owner' }] }),
  component: OwnerLayout,
})

/** Forms and threads with a composer take the whole screen. */
const HIDDEN_ON = [/^\/owner\/requests\/.+/, /^\/owner\/units\/new/, /^\/owner\/units\/[^/]+\/edit/]

function OwnerLayout() {
  const data = Route.useLoaderData()
  const { lang, setLang } = useI18n()
  // A new device has no language cookie yet: start in the language saved on the owner's profile.
  useEffect(() => {
    if (!hasLangCookie() && data.owner.language !== lang) setLang(data.owner.language)
  }, [data.owner.language, lang, setLang])
  const pending = data.payments.filter((p) => p.status === 'pending').length
  const open = data.requests.filter((r) => r.status !== 'done').length
  const tabs: Tab[] = [
    { to: '/owner', label: 'Home', icon: 'home', end: true },
    { to: '/owner/payments', label: 'Payments', icon: 'receipt', badge: pending },
    { to: '/owner/requests', label: 'Repairs', icon: 'wrench', badge: open },
    { to: '/owner/properties', label: 'Homes', icon: 'box' },
    { to: '/owner/more', label: 'More', icon: 'more' },
  ]
  return (
    <OwnerStoreProvider data={data}>
      <Outlet />
      <TabBar tabs={tabs} hiddenOn={HIDDEN_ON} app="Owner" />
    </OwnerStoreProvider>
  )
}
