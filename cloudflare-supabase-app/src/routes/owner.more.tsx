import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Field } from '@/components/owner/field'
import { PushToggle } from '@/components/push-toggle'
import { Avatar, Page, Row, Section, Seg, Sheet } from '@/components/shell'
import { broadcastNotice, updateOwnerProfile } from '@/lib/owner.functions'
import { useOwner } from '@/lib/owner-store'
import { signOut } from '@/lib/sign-out'
import { type Theme, useTheme } from '@/lib/theme'
import { useAction } from '@/lib/use-action'

export const Route = createFileRoute('/owner/more')({
  component: OwnerMore,
})

function OwnerMore() {
  const { owner, properties, notices, autopilot } = useOwner()
  const [theme, setTheme] = useTheme()
  const { run, busy } = useAction()
  const [sheet, setSheet] = useState<null | 'profile' | 'notice'>(null)
  const [profile, setProfile] = useState({ fullName: owner.name, phone: owner.phone, upiId: owner.upiId, pan: owner.pan })
  const [notice, setNotice] = useState({ propertyId: properties[0]?.id ?? '', title: '', text: '' })
  const unread = notices.filter((n) => n.unread).length
  const flats = properties.reduce((s, p) => s + p.units.length, 0)
  const tenants = properties.reduce((s, p) => s + p.units.filter((u) => u.tenant).length, 0)
  const target = properties.find((p) => p.id === notice.propertyId)
  const reach = target ? target.units.filter((u) => u.tenant).length : 0
  const apOn = Object.values(autopilot).filter(Boolean).length

  function openProfile() {
    setProfile({ fullName: owner.name, phone: owner.phone, upiId: owner.upiId, pan: owner.pan })
    setSheet('profile')
  }

  return (
    <Page title="More">
      <Section>
        <div className="card center-text" style={{ paddingTop: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Avatar name={owner.name} size="lg" />
          </div>
          <h2 className="t-title1 mt12">{owner.name}</h2>
          <p className="t-sub c2">
            Owner · {flats} flat{flats === 1 ? '' : 's'} · {tenants} tenant{tenants === 1 ? '' : 's'}
          </p>
          <button className="btn md tinted auto mt12" onClick={openProfile}>
            Edit profile
          </button>
        </div>
      </Section>

      <Section title="Automation">
        <div className="list icons">
          <Row icon="sparkle" iconBg="var(--purple-fill)" title="Autopilot" sub="Verified payments, late fees, renewals, repair follow-ups" value={apOn ? `${apOn} on` : 'Off'} chevron to="/owner/autopilot" />
          <PushToggle what="Payments, repairs and summaries" />
        </div>
      </Section>

      <Section title="Rent collection" footer="Tenants pay this UPI ID from any app. Your PAN is printed on receipts for their HRA claims.">
        <div className="list icons">
          <Row icon="rupee" iconBg="var(--accent-fill)" title="UPI ID" value={owner.upiId || 'Not set'} onClick={openProfile} chevron />
          <Row icon="idCard" iconBg="var(--indigo)" title="PAN" value={owner.pan || 'Not added'} onClick={openProfile} chevron />
          <Row icon="phone" iconBg="var(--green-fill)" title="Phone" value={owner.phone || '—'} onClick={openProfile} chevron />
          <Row icon="mail" iconBg="var(--purple-fill)" title="Email" value={owner.email} />
        </div>
      </Section>

      <Section title="Tenants">
        <div className="list icons">
          <Row icon="bell" iconBg="var(--orange)" title="Send a notice" sub="Water cut, society meeting, painting…" chevron onClick={() => setSheet('notice')} />
          <Row icon="bell" iconBg="var(--red-fill)" title="Notifications" value={unread ? `${unread} new` : undefined} chevron to="/owner/notifications" />
          <Row icon="shield" iconBg="var(--green-fill)" title="Verify a receipt" sub="Public page for banks and employers" chevron to="/verify" />
        </div>
      </Section>

      <Section title="Display">
        <Seg<Theme>
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'auto', label: 'Automatic' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </Section>

      <Section>
        <div className="list">
          <Row title="Sign out" danger onClick={() => void signOut()} />
        </div>
      </Section>

      <Sheet title="Edit profile" open={sheet === 'profile'} onClose={() => setSheet(null)}>
        <Section>
          <div className="list">
            <Field id="op-name" label="Name" value={profile.fullName} onChange={(v) => setProfile((p) => ({ ...p, fullName: v }))} autoComplete="name" maxLength={80} />
            <Field id="op-phone" label="Phone" type="tel" inputMode="tel" value={profile.phone} onChange={(v) => setProfile((p) => ({ ...p, phone: v }))} autoComplete="tel" maxLength={20} />
            <Field id="op-upi" label="UPI ID" value={profile.upiId} onChange={(v) => setProfile((p) => ({ ...p, upiId: v }))} placeholder="name@okhdfc" maxLength={100} />
            <Field id="op-pan" label="PAN" value={profile.pan} onChange={(v) => setProfile((p) => ({ ...p, pan: v }))} placeholder="Optional" maxLength={10} />
          </div>
          <button
            className="btn mt16"
            disabled={busy}
            onClick={async () => {
              const ok = await run(() => updateOwnerProfile({ data: profile }), { success: 'Profile saved' })
              if (ok) setSheet(null)
            }}
          >
            Save
          </button>
        </Section>
      </Sheet>

      <Sheet title="Send a notice" open={sheet === 'notice'} onClose={() => setSheet(null)}>
        {properties.length === 0 ? (
          <Section>
            <p className="t-sub c2">
              Add a home and invite tenants first. <Link to="/owner/properties">Go to Homes</Link>
            </p>
          </Section>
        ) : (
          <Section footer={`Arrives in the app for ${reach} tenant${reach === 1 ? '' : 's'} in ${target?.name ?? 'this home'}.`}>
            <div className="list">
              {properties.length > 1 && (
                <div className="field">
                  <label htmlFor="n-prop">Home</label>
                  <select id="n-prop" value={notice.propertyId} onChange={(e) => setNotice((n) => ({ ...n, propertyId: e.target.value }))}>
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <Field id="n-title" label="Title" value={notice.title} onChange={(v) => setNotice((n) => ({ ...n, title: v }))} placeholder="e.g. Water cut on Sunday" maxLength={100} />
              <div className="field stack">
                <label htmlFor="n-text">Details</label>
                <textarea id="n-text" rows={3} value={notice.text} onChange={(e) => setNotice((n) => ({ ...n, text: e.target.value }))} placeholder="Optional" maxLength={600} />
              </div>
            </div>
            <button
              className="btn mt16"
              disabled={busy || notice.title.trim().length < 3 || reach === 0}
              onClick={async () => {
                const r = await run(() => broadcastNotice({ data: { propertyId: notice.propertyId, title: notice.title.trim(), text: notice.text.trim() } }), { refresh: false, success: `Notice sent to ${reach} tenant${reach === 1 ? '' : 's'}`, icon: 'send' })
                if (r) {
                  setNotice((n) => ({ ...n, title: '', text: '' }))
                  setSheet(null)
                }
              }}
            >
              Send to {reach} tenant{reach === 1 ? '' : 's'}
            </button>
          </Section>
        )}
      </Sheet>
    </Page>
  )
}
