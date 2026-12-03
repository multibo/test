/** Email + password accounts through Supabase Auth. */
import { AuthError } from '@supabase/supabase-js'
import { useState } from 'react'

import { Icon } from './icons'
import { useI18n } from '@/lib/i18n'
import { getSupabaseBrowserClient } from '@/lib/supabase-browser'

export type AuthMode = 'signup' | 'login' | 'forgot'

function message(e: unknown, mode: AuthMode) {
  if (e instanceof AuthError) {
    const raw = (e.message || '').toLowerCase()
    if (raw.includes('not confirmed') || raw.includes('email_not_confirmed')) return 'Confirm your email first. Open the link we sent you, then sign in.'
    if (e.status === 401 || raw.includes('invalid')) return mode === 'login' ? 'That email and password don’t match. Try again or reset your password.' : 'Check your details and try again.'
    if (e.status === 403) return 'New sign-ups are closed right now.'
    if (e.status === 422 || e.status === 400) {
      if (raw.includes('password')) return 'Choose a stronger password (at least 8 characters).'
      if (raw.includes('registered') || raw.includes('exists') || raw.includes('already been registered')) return 'An account with this email already exists. Sign in instead.'
      return 'Check the email address and password.'
    }
    if (e.status === 429) return 'Too many attempts. Check your inbox for the last email, or try again in a few minutes.'
    if (e.status === 404) return 'We couldn’t find an account with that email.'
  }
  return 'We couldn’t reach the sign-in service. Check your connection and try again.'
}

export function AuthForm({
  initialMode = 'signup',
  defaultName = '',
  onSignedIn,
  beforeSignup,
  signupHint,
}: {
  initialMode?: AuthMode
  defaultName?: string
  onSignedIn: () => void
  /** Runs right before an account is created, e.g. to remember an invite code across email confirmation. */
  beforeSignup?: () => void
  signupHint?: string
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [name, setName] = useState(defaultName)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState<null | 'confirm' | 'recovery'>(null)
  const { t } = useI18n()

  function switchTo(m: AuthMode) {
    setMode(m)
    setError('')
    setSent(null)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setError('')
    const mail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return setError(t('Enter your email address.'))
    if (mode === 'signup' && name.trim().length < 2) return setError(t('Enter your full name.'))
    if (mode !== 'forgot' && password.length < 8) return setError(t('Your password needs at least 8 characters.'))
    setBusy(true)
    try {
      const supabase = await getSupabaseBrowserClient()
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(mail, {
          redirectTo: `${window.location.origin}/welcome?step=reset`,
        })
        if (error) throw error
        setSent('recovery')
      } else if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: mail, password })
        if (error) throw error
        onSignedIn()
        return
      } else {
        beforeSignup?.()
        const { data, error } = await supabase.auth.signUp({
          email: mail,
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/welcome`,
          },
        })
        if (error) throw error
        if (data.session) {
          onSignedIn()
          return
        }
        setSent('confirm')
      }
    } catch (err) {
      setError(t(message(err, mode)))
    }
    setBusy(false)
  }

  if (sent)
    return (
      <div className="card center-text auth-sent">
        <span className="auth-sent-ic">
          <Icon name="mail" />
        </span>
        <h2 className="t-title3 mt12">{t('Check your email')}</h2>
        <p className="t-sub c2 mt8">
          {sent === 'confirm'
            ? t('We sent a confirmation link to {email}. Open it on this phone to finish creating your account.', { email: email.trim() })
            : t('If {email} has an account, a link to set a new password is on its way.', { email: email.trim() })}
        </p>
        <p className="t-foot c2 mt12">{t('Nothing after a few minutes? Check spam, or wait 15 minutes before asking again.')}</p>
        <button type="button" className="btn plain mt8" onClick={() => switchTo('login')}>
          {t('Back to sign in')}
        </button>
      </div>
    )

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {mode !== 'forgot' && (
        <div className="seg" role="group" style={{ '--n': 2, '--i': mode === 'signup' ? 0 : 1 } as React.CSSProperties}>
          <button type="button" aria-pressed={mode === 'signup'} onClick={() => switchTo('signup')}>
            {t('Create account')}
          </button>
          <button type="button" aria-pressed={mode === 'login'} onClick={() => switchTo('login')}>
            {t('Sign in')}
          </button>
        </div>
      )}
      {mode === 'forgot' && <p className="t-sub c2">{t('Enter the email you signed up with and we’ll send a link to set a new password.')}</p>}
      <div className="list mt12">
        {mode === 'signup' && (
          <div className="field stack">
            <label htmlFor="auth-name">{t('Full name')}</label>
            <input id="auth-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('As on your ID')} required />
          </div>
        )}
        <div className="field stack">
          <label htmlFor="auth-email">{t('Email')}</label>
          <input id="auth-email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
        </div>
        {mode !== 'forgot' && (
          <div className="field stack">
            <label htmlFor="auth-password">{t('Password')}</label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? t('At least 8 characters') : t('Your password')}
              minLength={8}
              required
            />
          </div>
        )}
      </div>
      {mode === 'signup' && signupHint && <p className="t-foot c2 mt8 auth-hint">{signupHint}</p>}
      {error && (
        <div className="banner mt12" role="alert">
          <Icon name="alert" />
          <span className="grow">{error}</span>
        </div>
      )}
      <button className="btn mt16" type="submit" disabled={busy}>
        {busy ? t('Please wait…') : mode === 'signup' ? t('Create account') : mode === 'login' ? t('Sign in') : t('Send reset link')}
      </button>
      {mode === 'login' && (
        <button type="button" className="btn plain mt8" onClick={() => switchTo('forgot')}>
          {t('Forgot password?')}
        </button>
      )}
      {mode === 'forgot' && (
        <button type="button" className="btn plain mt8" onClick={() => switchTo('login')}>
          {t('Back to sign in')}
        </button>
      )}
    </form>
  )
}
