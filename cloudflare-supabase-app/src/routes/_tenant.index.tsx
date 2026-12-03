import { Link, createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'

import { Icon } from '@/components/icons'
import { PaySheet } from '@/components/pay-sheet'
import { PushNudge } from '@/components/push-toggle'
import { Col, Columns, NavButton, Page, Pill, Row, Section } from '@/components/shell'
import { daysUntil, firstName, money } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { onTimeStreak, tenantInsights } from '@/lib/smart'
import { useTenantStore } from '@/lib/store'

export const Route = createFileRoute('/_tenant/')({
  component: Home,
})

function Home() {
  const { tenant, lease, charges, payments, requests, notices, meterReadings } = useTenantStore()
  const [pay, setPay] = useState<false | 'pay' | 'pick'>(false)
  const { t, fmt } = useI18n()
  const current = charges.find((c) => !c.advance && (c.balance > 0 || c.pending > 0))
  const lastPaid = payments.find((p) => p.status === 'confirmed')
  const ahead = charges.filter((c) => c.advance)
  const insights = useMemo(() => tenantInsights(charges, payments, lease, meterReadings), [charges, payments, lease, meterReadings])
  const openReq = requests.filter((r) => r.status !== 'done')
  const unread = notices.filter((n) => n.unread).length
  const owner = firstName(tenant.owner.name)
  const overdue = current ? daysUntil(current.dueDate) < 0 && current.balance > 0 : false

  return (
    <Page
      title={`${fmt.greeting()}, ${firstName(tenant.fullName)}`}
      eyebrow={`${tenant.unitLabel} · ${tenant.propertyName}`}
      right={<NavButton icon="bell" label={t('Notifications')} to="/notifications" badge={unread} />}
      wide
    >
      <Columns>
        <Col>
          <Section>
            {current && current.balance > 0 ? (
              <div className={`hero due-hero ${overdue ? 'is-overdue' : ''}`}>
                <div className="between">
                  <span className="t-sub w6 due-k">{t('{month} rent', { month: fmt.month(current.month) })}</span>
                  <Pill status={overdue ? 'overdue' : current.status} />
                </div>
                <div className="amount mt8 money">{money(current.balance)}</div>
                <div className="due-facts">
                  <div>
                    <div className="k">{overdue ? t('Was due') : t('Due')}</div>
                    <div className={`v ${overdue ? 'c-red' : ''}`}>
                      {fmt.date(current.dueDate, true)}
                      <span className="t-foot c2" style={{ display: 'block', fontWeight: 500 }}>
                        {fmt.relDays(current.dueDate)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="k">{t('Includes')}</div>
                    <div className="v">
                      {current.lines.length === 1 ? t('1 item') : t('{n} items', { n: current.lines.length })}
                      <span className="t-foot c2" style={{ display: 'block', fontWeight: 500 }}>
                        {current.lines.map((l) => t(l.label.split(' ·')[0])).join(', ')}
                      </span>
                    </div>
                  </div>
                </div>
                <button className="btn mt16 pay-btn" onClick={() => setPay('pay')}>
                  <Icon name="rupee" /> {t('Pay {amount}', { amount: money(current.balance) })}
                </button>
                <div className="confidence">
                  <Icon name="shield" /> {t('Pay from any UPI app. {owner} confirms, and your receipt arrives here.', { owner })}
                </div>
              </div>
            ) : current && current.pending > 0 ? (
              <div className="hero paid-hero center-text">
                <div className="paid-check sent-check">
                  <Icon name="clock" />
                </div>
                <h2 className="t-title2 mt16">{t('Waiting for {owner}', { owner })}</h2>
                <p className="t-sub c2 mt8">
                  {t('You reported {amount} for {month}. Your receipt arrives as soon as {owner} confirms.', { amount: money(current.pending), month: fmt.month(current.month), owner })}
                </p>
                <div className="wait-steps mt16">
                  <span className="ws done">
                    <Icon name="check" /> {t('Paid')}
                  </span>
                  <i />
                  <span className="ws now">
                    <Icon name="clock" /> {t('{owner} confirms', { owner })}
                  </span>
                  <i />
                  <span className="ws">{t('Receipt')}</span>
                </div>
              </div>
            ) : (
              <div className="hero paid-hero center-text">
                <div className="paid-check">
                  <Icon name="check" />
                </div>
                <h2 className="t-title2 mt16">{t('You’re all paid up')}</h2>
                {lastPaid && <p className="t-sub c2 mt8">{t('Last payment {amount} on {date}.', { amount: money(lastPaid.amount), date: fmt.date(lastPaid.paidOn) })}</p>}
              </div>
            )}
          </Section>

          <Section>
            <div className="home-quick">
              <Link to="/requests/new">
                <span className="q-ic" style={{ color: 'var(--orange)' }}>
                  <Icon name="wrench" />
                </span>
                {t('Report a problem')}
              </Link>
              <Link to="/payments">
                <span className="q-ic" style={{ color: 'var(--green-fill)' }}>
                  <Icon name="receipt" />
                </span>
                {t('Receipts')}
              </Link>
              <Link to="/lease">
                <span className="q-ic" style={{ color: 'var(--accent)' }}>
                  <Icon name="fileSignature" />
                </span>
                {t('My lease')}
              </Link>
              <a href={`tel:${tenant.owner.phone}`}>
                <span className="q-ic" style={{ color: 'var(--purple-fill)' }}>
                  <Icon name="phone" />
                </span>
                {t('Call {owner}', { owner })}
              </a>
            </div>
          </Section>

          {current && current.balance > 0 && (
            <Section title={t('This month')} action={<Link to="/payments">{t('History')}</Link>}>
              <div className="list breakdown">
                {current.lines.map((l) => (
                  <div className="row" key={l.label}>
                    <span className="grow">
                      <span className="title" style={{ display: 'block' }}>
                        {t(l.label)}
                      </span>
                      {l.note && <span className="bd-due c2">{t(l.note)}</span>}
                    </span>
                    <span className="num">{money(l.amount)}</span>
                  </div>
                ))}
                <div className="row total">
                  <span className="grow">{t('Total')}</span>
                  <span className="money">{money(current.amount)}</span>
                </div>
              </div>
            </Section>
          )}

          {ahead.length > 0 && (
            <Section>
              <div className="ahead-card">
                <div className="ahead-top">
                  <span className="ahead-ic">
                    <Icon name="calendar" />
                  </span>
                  <div className="grow">
                    <b className="t-headline">{t('Pay ahead and relax')}</b>
                    <div className="t-sub c2">{t('Your lease allows up to {n} months in advance.', { n: lease.advanceMonthsAllowed })}</div>
                  </div>
                </div>
                <div className="ahead-months">
                  {ahead.map((c) => (
                    <span key={c.id} className={`am ${c.pending > 0 ? 'wait' : ''}`} style={c.pending > 0 ? undefined : { background: 'var(--fill-3)', color: 'var(--label-2)' }}>
                      {fmt.month(c.month, true)} · {money(c.amount)}
                    </span>
                  ))}
                </div>
                <button className="pay-ahead-link" onClick={() => setPay('pick')}>
                  {t('Pay several months')}
                </button>
              </div>
            </Section>
          )}

          {insights.length > 0 && (
            <Section title={t('Smart insights')}>
              <div className="insights">
                {insights.map((i) => (
                  <div key={i.id} className="insight-card">
                    <span className="icon-sq" style={{ background: i.tone, width: 36, height: 36, borderRadius: 10 }}>
                      <Icon name={i.icon} />
                    </span>
                    <span>
                      <b className="t-headline" style={{ fontSize: 16 }}>
                        {t(i.title)}
                      </b>
                      <span className="insight-text">{t(i.text)}</span>
                    </span>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {openReq.length > 0 && (
            <Section title={t('Repairs')} action={<Link to="/requests">{t('See all')}</Link>}>
              <div className="list icons">
                {openReq.slice(0, 2).map((r) => (
                  <Row
                    key={r.id}
                    icon="wrench"
                    iconBg={r.priority === 'high' ? 'var(--red-fill)' : 'var(--orange)'}
                    title={r.title}
                    sub={r.visit ? `${t('Visit')} ${fmt.date(r.visit.when, true)} · ${r.visit.who}` : t(r.timeline.find((s) => s.state === 'now')?.label ?? '')}
                    end={<Pill status={r.status} />}
                    to={`/requests/${r.id}`}
                  />
                ))}
              </div>
            </Section>
          )}
        </Col>
        <Col>
          <Section>
            <PushNudge text={t('Get rent reminders and receipts on your lock screen.')} />
          </Section>

          <Section>
            <Link to="/assistant" className="ai-card" style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', color: 'var(--label)' }}>
              <span className="ai-ic">
                <Icon name="sparkle" />
              </span>
              <span className="grow">
                <b className="t-headline" style={{ fontSize: 16 }}>
                  {t('Ask pOS Assist')}
                </b>
                <span className="t-sub c2" style={{ display: 'block' }}>
                  {t('Rent, deposit, receipts or lease questions, answered from your own tenancy.')}
                </span>
              </span>
              <Icon name="chevR" className="chev" />
            </Link>
          </Section>

          <Section footer={onTimeStreak(payments) > 1 ? t('On time {n} months in a row', { n: onTimeStreak(payments) }) : undefined}>
            <div className="list icons">
              <Row
                avatar={tenant.owner.name}
                title={tenant.owner.name}
                sub={t('Owner')}
                end={
                  <a className="btn sm whatsapp" href={`https://wa.me/${tenant.owner.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                    WhatsApp
                  </a>
                }
              />
              {tenant.caretaker && (
                <Row
                  avatar={tenant.caretaker.name}
                  title={tenant.caretaker.name}
                  sub={t('Caretaker')}
                  href={`tel:${tenant.caretaker.phone}`}
                  end={<Icon name="phone" style={{ width: 20, height: 20, color: 'var(--green-text)' }} />}
                />
              )}
            </div>
          </Section>
        </Col>
      </Columns>

      <PaySheet open={!!pay} onClose={() => setPay(false)} startWith={pay === 'pick' ? 'pick' : undefined} />
    </Page>
  )
}
