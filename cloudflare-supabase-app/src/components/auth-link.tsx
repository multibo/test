/** Completes Supabase PKCE and OTP callbacks from auth emails. */
import { useEffect } from 'react'

import { useToast } from './shell'
import { useI18n } from '@/lib/i18n'
import { PENDING_INVITE } from '@/lib/auth-intent'
import { getSupabaseBrowserClient } from '@/lib/supabase-browser'

const OTP_TYPES = new Set(['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email'])

function removeAuthParams(url: URL, names: string[]) {
  const clean = new URL(url)
  for (const name of names) clean.searchParams.delete(name)
  clean.hash = ''
  history.replaceState(null, '', clean.pathname + clean.search)
}

export function AuthLinkHandler() {
  const toast = useToast()
  const { t } = useI18n()
  useEffect(() => {
    const url = new URL(window.location.href)
    const query = url.searchParams
    const hash = new URLSearchParams(url.hash.slice(1))
    const authError = query.get('error_description') || hash.get('error_description')
    if (authError) {
      toast(authError || t('That sign-in link didn’t work.'), 'alert')
      removeAuthParams(url, ['error', 'error_code', 'error_description'])
      return
    }
    const code = query.get('code')
    const tokenHash = query.get('token_hash')
    const otpType = query.get('type')
    const accessToken = hash.get('access_token')
    const refreshToken = hash.get('refresh_token')
    if (!code && !(tokenHash && otpType && OTP_TYPES.has(otpType)) && !(accessToken && refreshToken)) return

    let cancelled = false
    async function completeAuthLink() {
      const supabase = await getSupabaseBrowserClient()
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (error) throw error
      } else if (tokenHash && otpType && OTP_TYPES.has(otpType)) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: otpType as 'signup' | 'invite' | 'magiclink' | 'recovery' | 'email_change' | 'email',
        })
        if (error) throw error
      } else if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        if (error) throw error
      }

      if (cancelled) return
      removeAuthParams(url, ['code', 'token_hash', 'type'])
      if (otpType === 'recovery' || query.get('step') === 'reset') return window.location.replace('/welcome?step=reset')
      if (otpType === 'email_change') {
        toast(t('Email address updated'))
        return
      }
      let invite: string | null = null
      try {
        invite = localStorage.getItem(PENDING_INVITE)
      } catch {
        /* private mode */
      }
      window.location.replace(invite ? `/join/${encodeURIComponent(invite)}` : '/')
    }

    void completeAuthLink().catch((error: unknown) => {
      if (cancelled) return
      console.error('Supabase auth callback failed:', error)
      history.replaceState(null, '', url.pathname)
      toast(t('That link has expired or was already used. Sign in, or ask for a new link.'), 'alert')
    })
    return () => {
      cancelled = true
    }
  }, [toast, t])
  return null
}
