import { createClientOnlyFn } from '@tanstack/react-start'

export const getSupabaseBrowserClient = createClientOnlyFn(async () => {
  const { getSupabaseBrowserClient: getClient } = await import('./supabase.client')
  return getClient()
})
