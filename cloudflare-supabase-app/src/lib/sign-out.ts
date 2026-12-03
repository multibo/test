import { getSupabaseBrowserClient } from './supabase-browser'

/** Ends the Supabase session, then reloads so every loader sees a signed-out visitor. */
export async function signOut() {
  const supabase = await getSupabaseBrowserClient()
  const { error } = await supabase.auth.signOut()
  if (error) throw error
  window.location.href = '/welcome'
}
