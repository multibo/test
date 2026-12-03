import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { AuthError } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

import { AuthForm } from '@/components/auth-form'
import { Icon } from '@/components/icons'
import { Seg, useToast } from '@/components/shell'
import { LANGUAGES, type Lang, useI18n } from '@/lib/i18n'
import { PENDING_INVITE, PENDING_ROLE, recall, remember } from '@/lib/auth-intent'
import { becomeOwner, getSession } from '@/lib/session.functions'
import { signOut } from '@/lib/sign-out'
import { getSupabaseBrowserClient } from '@/lib/supabase-browser'
import { errorText } from '@/lib/use-action'

type Step = 'intro' | 'setup' | 'reset'

/**
 * Sign-in and onboarding. `step=intro` (default) is the email + password form; `step=setup` is for signed-in people
 * without a home yet (owners fill in their payout details, tenants enter their invite code); `step=reset` sets a new
 * password after the recovery link.
 */
export const Route = createFileRoute('/welcome')({
  validateSearch: (s: Record<string, unknown>): { step?: Step } => ({
    step: s.step === 'setup' || s.step === 'reset' ? s.step : undefined,
  }),
  loaderDeps: ({ search }) => ({ step: search.step }),
  loader: async ({ deps }) => {
    const session = await getSession()
    if (deps.step !== 'reset' && session.profile) {
      if (session.profile.role === 'owner') throw redirect({ to: '/owner' })
      if (session.profile.unitId) throw redirect({ to: '/' })
    }
    return session
  },
  head: () => ({ meta: [{ title: 'Welcome · pOS Tenant' }] }),
  component: Welcome,
})

const PERKS = [
  { icon: 'rupee', color: 'var(--accent-fill)', title: 'Pay rent from any UPI app', text: 'GPay, PhonePe, Paytm or BHIM. Your owner confirms and the receipt lands here.' },
  { icon: 'wrench', color: 'var(--orange)', title: 'Repairs with photos', text: 'Report a problem in your own words. Smart triage sends it to the right person.' },
  { icon: 'sparkle', color: 'var(--purple-fill)', title: 'Answers about your tenancy', text: 'Deposit, notice period, rent increase: ask pOS Assist anytime.' },
] as const

/** Where to go after signing in: back to an invite link if one was opened, otherwise the app decides. */
function afterSignIn() {
  const invite = recall(PENDING_INVITE)
  window.location.href = invite ? `/join/${encodeURIComponent(invite)}` : '/'
}

function Welcome() {
  const session = Route.useLoaderData()
  const { step: rawStep } = Route.useSearch()
  const signedIn = !!session.user
  const step: Step = rawStep === 'reset' && signedIn ? 'reset' : signedIn ? 'setup' : 'intro'
  const { t, lang, setLang } = useI18n()

  return (
    <main className="welcome page fade" style={{ paddingBottom: 'calc(var(--safe-b) + 24px)' }}>
      <div className="welcome-hero">
        <div className="welcome-lang" style={{ width: 200, marginLeft: 'auto', marginBottom: 8 }} title={t('Language')}>
          <Seg<Lang> value={lang} onChange={setLang} options={LANGUAGES} />
        </div>
        <img className="welcome-art" src="/img/welcome-hero.svg" alt={t('An apartment building beside a phone showing rent paid by UPI')} width={420} height={289} />
        <img className="app-icon" src="/icons/icon.svg" alt="" width={64} height={64} />
        <h1 className="wordmark">
          p<i>OS</i> Tenant
        </h1>
        <p className="t-callout c2">
          {step === 'intro' ? t('Your rent, repairs and receipts, all in one calm place.') : step === 'reset' ? t('Choose a new password for your account.') : t('Signed in as {email}', { email: session.user?.email ?? '' })}
        </p>
      </div>

      {step === 'intro' && <Intro />}
      {step === 'setup' && <Setup session={session} />}
      {step === 'reset' && <Reset />}

      <p className="legal">{t('By continuing you agree to the pOS Terms and Privacy Policy. Your data stays between you and your owner.')}</p>
    </main>
  )
}

function Intro() {
  const { t } = useI18n()
  return (
    <>
      <div className="perks">
        {PERKS.map((p) => (
          <div className="perk" key={p.title}>
            <span className="icon-sq" style={{ background: p.color }}>
              <Icon name={p.icon} />
            </span>
            <div>
              <b>{t(p.title)}</b>
              <span>{t(p.text)}</span>
            </div>
          </div>
        ))}
      </div>
      <AuthForm onSignedIn={afterSignIn} signupHint={t('Owners: create an account here to add your homes. Tenants: you can also open the invite link your owner sent you.')} />
      <div className="banner blue notice mt16">
        <Icon name="mail" />
        <span className="grow">
          <span>{t('Got an invite link from your owner? Open it on this phone and you’ll be linked to your flat as soon as you sign in.')}</span>
        </span>
      </div>
    </>
  )
}

/* ---------------- Setup: owner details or invite code ---------------- */

function Setup({ session }: { session: Awaited<ReturnType<typeof getSession>> }) {
  const navigate = useNavigate()
  const { t } = useI18n()
  const isTenant = session.profile?.role === 'tenant'
  const [role, setRole] = useState<'owner' | 'tenant' | null>(isTenant ? 'tenant' : null)
  useEffect(() => {
    if (isTenant) return
    const r = recall(PENDING_ROLE)
    if (r === 'owner' || r === 'tenant') setRole(r)
  }, [isTenant])
  const [code, setCode] = useState('')
  const cleanCode = code.trim().toUpperCase().replace(/^.*\/JOIN\//, '').replace(/[^A-Z0-9]/g, '')

  function pick(r: 'owner' | 'tenant') {
    setRole(r)
    remember(PENDING_ROLE, r)
  }

  return (
    <>
      {!isTenant && (
        <section className="section" style={{ margin: 0 }}>
          <div className="section-head">
            <h2>{t('How will you use pOS?')}</h2>
          </div>
          <div className="stack-8" style={{ display: 'grid', gap: 10 }}>
            <button type="button" className="choice" aria-pressed={role === 'owner'} onClick={() => pick('owner')}>
              <span className="icon-sq" style={{ background: 'var(--accent-fill)' }}>
                <Icon name="home" />
              </span>
              <span className="grow">
                <b>{t('I own a home I rent out')}</b>
                <span>{t('Add flats, invite tenants, confirm UPI rent and issue receipts.')}</span>
              </span>
              <span className="radio">{role === 'owner' && <Icon name="check" />}</span>
            </button>
            <button type="button" className="choice" aria-pressed={role === 'tenant'} onClick={() => pick('tenant')}>
              <span className="icon-sq" style={{ background: 'var(--orange)' }}>
                <Icon name="idCard" />
              </span>
              <span className="grow">
                <b>{t('I rent a home')}</b>
                <span>{t('Join your flat with the invite code from your owner.')}</span>
              </span>
              <span className="radio">{role === 'tenant' && <Icon name="check" />}</span>
            </button>
          </div>
        </section>
      )}

      {role === 'owner' && <OwnerSetup defaultName={session.user?.name ?? ''} />}

      {role === 'tenant' && (
        <form
          className="auth-form mt16"
          onSubmit={(e) => {
            e.preventDefault()
            if (cleanCode.length >= 4) void navigate({ to: '/join/$code', params: { code: cleanCode } })
          }}
        >
          {isTenant && <p className="t-sub c2 mb8">{t('Your account isn’t linked to a flat right now. Enter the invite code from your owner to join one.')}</p>}
          <div className="list">
            <div className="field stack">
              <label htmlFor="invite-code">{t('Invite code or link')}</label>
              <input id="invite-code" autoCapitalize="characters" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('e.g. {code}', { code: 'K7QM2XRP' })} />
            </div>
          </div>
          <p className="t-foot c2 mt8 auth-hint">{t('Your owner can share it from their pOS app: Homes → your flat → Invite tenant.')}</p>
          <button className="btn mt16" type="submit" disabled={cleanCode.length < 4}>
            {t('Continue')}
          </button>
        </form>
      )}

      <button type="button" className="btn plain mt16" style={{ width: '100%' }} onClick={() => void signOut()}>
        {t('Use a different account')}
      </button>
    </>
  )
}

function OwnerSetup({ defaultName }: { defaultName: string }) {
  const [form, setForm] = useState({ fullName: defaultName, phone: '', upiId: '', pan: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { t } = useI18n()
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      await becomeOwner({ data: form })
      remember(PENDING_ROLE, null)
      window.location.href = '/owner'
      return
    } catch (err) {
      setError(t(errorText(err)))
    }
    setBusy(false)
  }

  return (
    <form className="auth-form mt16" onSubmit={submit} noValidate>
      <div className="list">
        <div className="field stack">
          <label htmlFor="o-name">{t('Full name')}</label>
          <input id="o-name" autoComplete="name" value={form.fullName} onChange={set('fullName')} placeholder={t('As on your PAN card')} />
        </div>
        <div className="field stack">
          <label htmlFor="o-phone">{t('Mobile number')}</label>
          <input id="o-phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="98200 41235" />
        </div>
        <div className="field stack">
          <label htmlFor="o-upi">{t('UPI ID for rent')}</label>
          <input id="o-upi" autoCapitalize="none" autoComplete="off" value={form.upiId} onChange={set('upiId')} placeholder="name@okhdfc" />
        </div>
        <div className="field stack">
          <label htmlFor="o-pan">{t('PAN (optional)')}</label>
          <input id="o-pan" autoCapitalize="characters" autoComplete="off" value={form.pan} onChange={set('pan')} placeholder="ABCDE1234F" maxLength={10} />
        </div>
      </div>
      <p className="t-foot c2 mt8 auth-hint">{t('Tenants pay this UPI ID directly. Your PAN is printed on receipts so tenants can claim HRA.')}</p>
      {error && (
        <div className="banner mt12" role="alert">
          <Icon name="alert" />
          <span className="grow">{error}</span>
        </div>
      )}
      <button className="btn mt16" type="submit" disabled={busy}>
        {busy ? t('Setting up…') : t('Start managing my homes')}
      </button>
    </form>
  )
}

/* ---------------- Reset password ---------------- */

function Reset() {
  const toast = useToast()
  const { t } = useI18n()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setError('')
    if (password.length < 8) return setError(t('Your password needs at least 8 characters.'))
    if (password !== confirm) return setError(t('The two passwords don’t match.'))
    setBusy(true)
    try {
      const supabase = await getSupabaseBrowserClient()
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      toast(t('Password updated'), 'lock')
      setTimeout(() => (window.location.href = '/'), 600)
      return
    } catch (err) {
      setError(t(err instanceof AuthError && err.status === 422 ? 'Choose a stronger password (at least 8 characters).' : 'That reset link has expired. Ask for a new one from the sign-in screen.'))
    }
    setBusy(false)
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <div className="list">
        <div className="field stack">
          <label htmlFor="new-password">{t('New password')}</label>
          <input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('At least 8 characters')} autoFocus />
        </div>
        <div className="field stack">
          <label htmlFor="confirm-password">{t('Type it again')}</label>
          <input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={t('Same password')} />
        </div>
      </div>
      {error && (
        <div className="banner mt12" role="alert">
          <Icon name="alert" />
          <span className="grow">{error}</span>
        </div>
      )}
      <button className="btn mt16" type="submit" disabled={busy}>
        {busy ? t('Saving…') : t('Save new password')}
      </button>
    </form>
  )
}
