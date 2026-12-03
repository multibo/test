import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import { RecordPaymentSheet, payableUnits } from '@/components/owner/sheets'
import { PushNudge } from '@/components/push-toggle'
import { UnitPill, unitState } from '@/components/owner/unit-status'
import { Col, Columns, Empty, NavButton, Page, Pill, Row, Section } from '@/components/shell'
import { addDays, firstName, money } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { CATEGORY_ICON } from '@/lib/smart'
import { useOwner } from '@/lib/owner-store'

export const Route = createFileRoute('/owner/')({
  component: OwnerHome,
})

function OwnerHome() {
  const { owner, properties, payments, requests, notices, collectedThisMonth, collectedThisFy, today, autopilot, activity } = useOwner()
  const { t, fmt } = useI18n()
  const [record, setRecord] = useState(false)
  const units = properties.flatMap((p) => p.units.map((u) => ({ ...u, propertyName: p.name })))
  const occupied = units.filter((u) => u.tenant)
  const pending = payments.filter((p) => p.status === 'pending')
  const outstanding = occupied.reduce((s, u) => s + u.outstanding, 0)
  const awaiting = occupied.reduce((s, u) => s + u.awaiting, 0)
  const overdue = occupied.filter((u) => u.overdue)
  const urgent = requests.filter((r) => r.status !== 'done')
  const unread = notices.filter((n) => n.unread).length
  const expected = collectedThisMonth + outstanding + awaiting
  const pct = expected > 0 ? Math.min(100, Math.round((collectedThisMonth / expected) * 100)) : 0
  const leaseSoon = occupied.filter((u) => u.leaseEnd && u.leaseEnd >= today && u.leaseEnd <= addDays(today, 60))
  const apOn = Object.values(autopilot).filter(Boolean).length
  const apMonth = activity.filter((a) => a.at.slice(0, 7) === today.slice(0, 7))
  const autoConfirmed = apMonth.filter((a) => a.kind === 'confirm')
  const lastAuto = activity[0]

  return (
    <Page
      title={`${fmt.greeting()}, ${firstName(owner.name)}`}
      eyebrow={t('pOS Owner')}
      right={<NavButton icon="bell" label={t('Notifications')} to="/owner/notifications" badge={unread} />}
      wide={units.length > 0}
    >
      {units.length === 0 ? (
        <Section>
          <div className="card">
            <Empty icon="home" title={t('Add your first home')} text={t('Add a building or house, then each flat with its rent and lease. You’ll get an invite link to send your tenant on WhatsApp.')}>
              <Link to="/owner/properties" search={{ add: true }} className="btn md auto" style={{ textDecoration: 'none' }}>
                <Icon name="plus" /> {t('Add a home')}
              </Link>
            </Empty>
          </div>
        </Section>
      ) : (
        <>
          <Columns>
            <Col>
              <Section>
                <div className="hero collect-hero">
                  <div className="between">
                    <span className="t-sub w6 c2">{t('Collected in {month}', { month: fmt.month(today.slice(0, 7)) })}</span>
                    <span className="t-foot c2">{pct}%</span>
                  </div>
                  <div className="amount mt8 money">{money(collectedThisMonth)}</div>
                  <div className="meter mt12" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={t('Rent collected this month')}>
                    <span style={{ '--p': pct / 100 } as React.CSSProperties} />
                  </div>
                  <div className="due-facts">
                    <div>
                      <div className="k">{t('Still due')}</div>
                      <div className={`v ${overdue.length ? 'c-red' : ''}`}>{money(outstanding)}</div>
                    </div>
                    <div>
                      <div className="k">{t('To confirm')}</div>
                      <div className="v">{money(awaiting)}</div>
                    </div>
                  </div>
                  <button className="btn mt16 tinted" onClick={() => setRecord(true)} disabled={!occupied.length}>
                    <Icon name="rupee" /> {t('Record cash or bank payment')}
                  </button>
                </div>
              </Section>

              <Section>
                <div className="stats">
                  <div className="stat">
                    <div className="k">
                      <Icon name="home" /> {t('Occupied')}
                    </div>
                    <div className="v">
                      {occupied.length}/{units.length}
                    </div>
                  </div>
                  <div className="stat">
                    <div className="k">
                      <Icon name="receipt" /> {fmt.fy(today)}
                    </div>
                    <div className="v money">{money(collectedThisFy)}</div>
                  </div>
                </div>
              </Section>

              {pending.length > 0 && (
                <Section
                  title={t('Confirm payments')}
                  action={<Link to="/owner/payments">{t('See all')}</Link>}
                  footer={t('Check your bank or UPI app, then confirm. Your tenant gets a verifiable receipt instantly.')}
                >
                  <div className="list">
                    {pending.slice(0, 4).map((p) => (
                      <Row
                        key={p.id}
                        avatar={p.tenantName}
                        title={`${money(p.amount)} · ${p.tenantName}`}
                        sub={`${p.unitLabel} · ${p.months.map((m) => fmt.month(m, true)).join(', ')}${p.utr ? ` · UTR ${p.utr}` : ''}`}
                        end={<Pill status="pending" label={t('Check')} />}
                        chevron
                        to={`/owner/payments/${p.id}`}
                      />
                    ))}
                  </div>
                </Section>
              )}

              {overdue.length > 0 && (
                <Section title={t('Overdue')} footer={t('pOS reminds tenants automatically 3 days before, on the due date and when rent is overdue.')}>
                  <div className="list">
                    {overdue.map((u) => (
                      <Row
                        key={u.id}
                        avatar={u.tenant!.name}
                        title={u.tenant!.name}
                        sub={`${u.label} · ${u.current ? t('{amount} due since {date}', { amount: money(u.outstanding), date: fmt.date(u.current.dueDate) }) : t('{amount} due', { amount: money(u.outstanding) })}`}
                        end={
                          <a
                            className="btn sm whatsapp"
                            style={{ textDecoration: 'none' }}
                            target="_blank"
                            rel="noopener noreferrer"
                            href={`https://wa.me/${u.tenant!.phone.replace(/\D/g, '')}?text=${encodeURIComponent(t('Hi {name}, a gentle reminder that {amount} rent for {flat} is pending. You can pay from the pOS app. Thank you!', { name: firstName(u.tenant!.name), amount: money(u.outstanding), flat: u.label }))}`}
                          >
                            {t('Remind')}
                          </a>
                        }
                      />
                    ))}
                  </div>
                </Section>
              )}

              {urgent.length > 0 && (
                <Section title={t('Repairs')} action={<Link to="/owner/requests">{t('See all')}</Link>}>
                  <div className="list icons">
                    {urgent.slice(0, 3).map((r) => (
                      <Row
                        key={r.id}
                        icon={CATEGORY_ICON[r.category].icon}
                        iconBg={r.priority === 'high' ? 'var(--red-fill)' : CATEGORY_ICON[r.category].color}
                        title={r.title}
                        sub={`${r.unitLabel} · ${r.tenantName || t('Tenant')} · ${fmt.date(r.createdAt)}`}
                        end={<Pill status={r.status === 'open' && r.priority === 'high' ? 'high' : r.status} />}
                        to={`/owner/requests/${r.id}`}
                      />
                    ))}
                  </div>
                </Section>
              )}
            </Col>
            <Col>
              <Section>
                <Link to="/owner/autopilot" className="autopilot-card">
                  <div className="ap-top">
                    <span className="ap-ic">
                      <Icon name="sparkle" />
                    </span>
                    <div className="grow">
                      <b className="t-headline">{apOn ? t('Autopilot is on') : t('Autopilot is off')}</b>
                      <div className="t-sub c2">
                        {apMonth.length ? t('{n} things handled for you this month', { n: apMonth.length }) : t('Bills, reminders, verified payments, late fees and renewals run on their own.')}
                      </div>
                    </div>
                    <Icon name="chevR" className="chev" />
                  </div>
                  <div className="ap-chips">
                    {autoConfirmed.length > 0 && (
                      <span className="ap-chip on">
                        <Icon name="checkCircle" /> {t('{amount} auto-confirmed', { amount: money(autoConfirmed.reduce((s, a) => s + (a.amount ?? 0), 0)) })}
                      </span>
                    )}
                    <span className={`ap-chip ${autopilot.autoConfirm ? 'on' : ''}`}>
                      <Icon name={autopilot.autoConfirm ? 'check' : 'x'} /> {t('Payments')}
                    </span>
                    <span className={`ap-chip ${autopilot.lateFees ? 'on' : ''}`}>
                      <Icon name={autopilot.lateFees ? 'check' : 'x'} /> {t('Late fees')}
                    </span>
                    <span className={`ap-chip ${autopilot.autoRenew ? 'on' : ''}`}>
                      <Icon name={autopilot.autoRenew ? 'check' : 'x'} /> {t('Renewals')}
                    </span>
                    <span className={`ap-chip ${autopilot.repairFollowUps ? 'on' : ''}`}>
                      <Icon name={autopilot.repairFollowUps ? 'check' : 'x'} /> {t('Repairs')}
                    </span>
                  </div>
                  {lastAuto && (
                    <div className="t-foot c2 mt12">
                      {t('Latest')}: {lastAuto.title}
                    </div>
                  )}
                </Link>
              </Section>

              <Section>
                <PushNudge text={t('Know the moment rent arrives or a repair is reported.')} />
              </Section>

              {leaseSoon.length > 0 && (
                <Section title={t('Leases ending soon')} footer={t('Renew the lease from the flat’s page, or start looking for the next tenant.')}>
                  <div className="list icons">
                    {leaseSoon.map((u) => (
                      <Row
                        key={u.id}
                        icon="fileSignature"
                        iconBg="var(--indigo)"
                        title={`${u.label} · ${u.tenant!.name}`}
                        sub={t('Ends {date}', { date: fmt.date(u.leaseEnd) })}
                        chevron
                        to={`/owner/units/${u.id}`}
                      />
                    ))}
                  </div>
                </Section>
              )}

              <Section title={t('Your flats')} action={<Link to="/owner/properties">{t('Manage')}</Link>}>
                <div className="list">
                  {units
                    .slice()
                    .sort((a, b) => rank(a) - rank(b))
                    .slice(0, 8)
                    .map((u) => (
                      <Row
                        key={u.id}
                        avatar={u.tenant?.name ?? u.label}
                        title={u.label}
                        sub={u.tenant ? `${u.tenant.name} · ${u.propertyName}` : `${u.propertyName} · ${t('Invite a tenant')}`}
                        end={<UnitPill unit={u} />}
                        chevron
                        to={`/owner/units/${u.id}`}
                      />
                    ))}
                </div>
              </Section>
            </Col>
          </Columns>
        </>
      )}

      <RecordPaymentSheet open={record} onClose={() => setRecord(false)} units={payableUnits(properties)} />
    </Page>
  )
}

const ORDER = ['pending', 'overdue', 'due', 'paid', 'upcoming']
const rank = (u: Parameters<typeof unitState>[0]) => ORDER.indexOf(unitState(u).status)
