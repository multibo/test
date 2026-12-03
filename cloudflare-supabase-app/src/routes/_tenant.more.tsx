import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import { PushToggle } from '@/components/push-toggle'
import { Avatar, Page, Row, Section, Seg } from '@/components/shell'
import { dateLabel } from '@/lib/format'
import { setPreferences } from '@/lib/session.functions'
import { signOut } from '@/lib/sign-out'
import { type Theme, useTheme } from '@/lib/theme'
import { useTenantStore } from '@/lib/store'
import { useAction } from '@/lib/use-action'

export const Route = createFileRoute('/_tenant/more')({
  component: More,
})

function More() {
  const { tenant, notices } = useTenantStore()
  const [theme, setTheme] = useTheme()
  const [reminders, setReminders] = useState(tenant.reminders)
  const { run } = useAction()

  async function toggleReminders(on: boolean) {
    setReminders(on)
    const ok = await run(() => setPreferences({ data: { reminders: on } }), { success: on ? 'Rent reminders on' : 'Rent reminders off', icon: 'calendar' })
    if (!ok) setReminders(!on)
  }
  const unread = notices.filter((n) => n.unread).length

  return (
    <Page title="More">
      <Section>
        <div className="card center-text" style={{ paddingTop: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Avatar name={tenant.fullName} size="lg" />
          </div>
          <h2 className="t-title1 mt12">{tenant.fullName}</h2>
          <p className="t-sub c2">
            {tenant.unitLabel} · {tenant.propertyName}
          </p>
          <p className="t-foot c2 mt8">Tenant since {dateLabel(tenant.memberSince)}</p>
        </div>
      </Section>

      <Section title="My home">
        <div className="list icons">
          <Row icon="fileSignature" iconBg="var(--accent-fill)" title="Lease" sub="Rent, deposit, notice and clauses" chevron to="/lease" />
          <Row icon="file" iconBg="var(--purple-fill)" title="Documents" sub="Agreement, receipts, inspection" chevron to="/documents" />
          <Row icon="zap" iconBg="var(--teal)" title="Electricity usage" sub="Meter readings and bills" chevron to="/lease" />
          <Row icon="download" iconBg="var(--indigo)" title="Rent statement" sub="Receipts for HRA and visa applications" chevron to="/payments/statement" />
          <Row icon="bell" iconBg="var(--red-fill)" title="Notifications" value={unread ? `${unread} new` : undefined} chevron to="/notifications" />
        </div>
      </Section>

      <Section title="Contacts">
        <div className="list">
          <Row avatar={tenant.owner.name} title={tenant.owner.name} sub={`Owner · UPI ${tenant.owner.upiId}`} href={`tel:${tenant.owner.phone}`} end={<Icon name="phone" style={{ width: 20, height: 20, color: 'var(--green-text)' }} />} />
          {tenant.caretaker && <Row avatar={tenant.caretaker.name} title={tenant.caretaker.name} sub="Caretaker" href={`tel:${tenant.caretaker.phone}`} end={<Icon name="phone" style={{ width: 20, height: 20, color: 'var(--green-text)' }} />} />}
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

      <Section title="Settings" footer="Rent reminders arrive 3 days before the due date, on the day, and if a bill becomes overdue. Turn on phone notifications to get them on your lock screen.">
        <div className="list icons">
          <label className={`row toggle-row ${reminders ? 'is-on' : ''}`}>
            <span className="icon-sq" style={{ background: 'var(--orange)' }}>
              <Icon name="calendar" />
            </span>
            <span className="grow title">Rent reminders</span>
            <span className="switch-state">{reminders ? 'On' : 'Off'}</span>
            <span className="switch">
              <input type="checkbox" checked={reminders} onChange={(e) => void toggleReminders(e.target.checked)} />
              <span />
            </span>
          </label>
          <PushToggle />
          <Row icon="phone" iconBg="var(--green-fill)" title="Phone" value={tenant.phone || '—'} />
          <Row icon="mail" iconBg="var(--accent-fill)" title="Email" value={tenant.email} />
        </div>
      </Section>

      <Section>
        <div className="list">
          <Row title="Sign out" danger onClick={() => void signOut()} />
        </div>
      </Section>
    </Page>
  )
}
