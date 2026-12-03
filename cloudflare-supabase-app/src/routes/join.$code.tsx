import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { AuthForm } from '@/components/auth-form'
import { Icon } from '@/components/icons'
import { Empty } from '@/components/shell'
import { PENDING_INVITE, PENDING_ROLE, remember } from '@/lib/auth-intent'
import { money } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { getInvite, getSession, joinUnit } from '@/lib/session.functions'
import { signOut } from '@/lib/sign-out'
import { errorText } from '@/lib/use-action'

/** Invite link an owner shares with a tenant: shows the flat, signs the tenant in, then links their account to it. */
export const Route = createFileRoute('/join/$code')({
  loader: async ({ params }) => {
    const [invite, session] = await Promise.all([getInvite({ data: { code: params.code } }), getSession()])
    return { invite, session }
  },
  head: () => ({ meta: [{ title: 'Join your flat · pOS Tenant' }, { name: 'robots', content: 'noindex' }] }),
  component: Join,
})

function Join() {
  const { code } = Route.useParams()
  const { invite, session } = Route.useLoaderData()
  const signedIn = !!session.user
  const { t } = useI18n()

  // Remember the code across the email-confirmation round trip, so the confirmation link brings people back here.
  useEffect(() => {
    if (invite && !invite.taken) {
      remember(PENDING_INVITE, invite.code)
      remember(PENDING_ROLE, 'tenant')
    } else remember(PENDING_INVITE, null)
  }, [invite])

  return (
    <main className="welcome page fade" style={{ paddingBottom: 'calc(var(--safe-b) + 24px)' }}>
      <div className="welcome-hero" style={{ paddingBottom: 18 }}>
        <img className="app-icon" src="/icons/icon.svg" alt="" width={64} height={64} style={{ marginTop: 12 }} />
        <h1 className="wordmark">
          p<i>OS</i> Tenant
        </h1>
        <p className="t-callout c2">{invite && !invite.taken ? t('{owner} invited you to your flat', { owner: invite.ownerName }) : t('Join your flat')}</p>
      </div>

      {!invite ? (
        <div className="card">
          <Empty icon="mail" title={t('This invite link doesn’t work')} text={t('We couldn’t find a flat for the code {code}. Ask your owner to share the link again from their pOS app.', { code: code.toUpperCase() })} />
        </div>
      ) : invite.taken ? (
        <div className="card">
          <Empty icon="lock" title={t('This invite was already used')} text={t('{flat} is already linked to a tenant. If that wasn’t you, ask {owner} for a new link.', { flat: `${invite.unitLabel}, ${invite.propertyName}`, owner: invite.ownerName })}>
            {signedIn && (
              <a className="btn md auto" href="/" style={{ textDecoration: 'none' }}>
                {t('Open pOS')}
              </a>
            )}
          </Empty>
        </div>
      ) : (
        <>
          <div className="card invite-card">
            <div className="hstack" style={{ gap: 12, alignItems: 'center' }}>
              <span className="icon-sq" style={{ background: 'var(--accent-fill)', width: 44, height: 44, borderRadius: 13 }}>
                <Icon name="home" />
              </span>
              <span className="grow">
                <b className="t-headline" style={{ display: 'block' }}>
                  {invite.unitLabel}, {invite.propertyName}
                </b>
                {invite.propertyAddress && <span className="t-foot c2">{invite.propertyAddress}</span>}
              </span>
            </div>
            <div className="due-facts mt16">
              <div>
                <div className="k">{t('Rent')}</div>
                <div className="v money">{money(invite.rent)}</div>
              </div>
              <div>
                <div className="k">{t('Maintenance')}</div>
                <div className="v money">{invite.maintenance ? money(invite.maintenance) : t('Included')}</div>
              </div>
            </div>
            <p className="t-foot c2 mt12">{t('Owner: {owner}. Your bills, receipts and repair requests will be shared with them only.', { owner: invite.ownerName })}</p>
          </div>

          <div className="mt16">
            {!signedIn ? (
              <AuthForm
                onSignedIn={() => window.location.reload()}
                beforeSignup={() => {
                  remember(PENDING_INVITE, invite.code)
                  remember(PENDING_ROLE, 'tenant')
                }}
                signupHint={t('Create your own account with your email. You’ll use it to sign in to pOS on any phone.')}
              />
            ) : session.profile?.role === 'owner' ? (
              <div className="banner" role="alert">
                <Icon name="alert" />
                <span className="grow">
                  <b>{t('You’re signed in as an owner')}</b>
                  <span>{t('Owner and tenant accounts are kept separate. Sign out, then create a tenant account with a different email to join this flat.')}</span>
                </span>
              </div>
            ) : session.profile?.unitId ? (
              <div className="banner blue">
                <Icon name="home" />
                <span className="grow">
                  <b>{t('Your account is already linked to a flat')}</b>
                  <span>{t('Ask your current owner to end that tenancy in pOS first, then open this link again.')}</span>
                </span>
              </div>
            ) : (
              <JoinForm code={invite.code} defaultName={session.profile?.fullName || session.user?.name || ''} defaultPhone={session.profile?.phone ?? ''} />
            )}
            {signedIn && (
              <button type="button" className="btn plain mt12" style={{ width: '100%' }} onClick={() => void signOut()}>
                {t('Not {email}? Sign out', { email: session.user?.email ?? '' })}
              </button>
            )}
          </div>
        </>
      )}
    </main>
  )
}

function JoinForm({ code, defaultName, defaultPhone }: { code: string; defaultName: string; defaultPhone: string }) {
  const [fullName, setFullName] = useState(defaultName)
  const [phone, setPhone] = useState(defaultPhone.replace(/^\+91/, ''))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { t } = useI18n()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      await joinUnit({ data: { code, fullName, phone } })
      remember(PENDING_INVITE, null)
      remember(PENDING_ROLE, null)
      window.location.href = '/'
      return
    } catch (err) {
      setError(t(errorText(err)))
    }
    setBusy(false)
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <div className="list">
        <div className="field stack">
          <label htmlFor="j-name">{t('Full name')}</label>
          <input id="j-name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={t('As on your rent agreement')} />
        </div>
        <div className="field stack">
          <label htmlFor="j-phone">{t('Mobile number')}</label>
          <input id="j-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98200 41235" />
        </div>
      </div>
      <p className="t-foot c2 mt8 auth-hint">{t('Your owner sees your name and number so they can reach you about repairs and rent.')}</p>
      {error && (
        <div className="banner mt12" role="alert">
          <Icon name="alert" />
          <span className="grow">{error}</span>
        </div>
      )}
      <button className="btn mt16" type="submit" disabled={busy}>
        {busy ? t('Joining…') : t('Join my flat')}
      </button>
    </form>
  )
}
