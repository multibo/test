import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import { Page, Pill, Row, Section, Seg } from '@/components/shell'
import { fyStart, money } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { onTimeStreak } from '@/lib/smart'
import { useTenantStore } from '@/lib/store'

export const Route = createFileRoute('/_tenant/payments/')({
  component: Payments,
})

const METHOD = {
  upi: { icon: 'rupee', color: 'var(--accent-fill)', label: 'UPI' },
  bank: { icon: 'card', color: 'var(--indigo)', label: 'Bank transfer' },
  cash: { icon: 'rupee', color: 'var(--green-fill)', label: 'Cash' },
} as const

function Payments() {
  const { payments, charges, today } = useTenantStore()
  const [filter, setFilter] = useState<'all' | 'pending'>('all')
  const { t, fmt } = useI18n()
  const confirmed = payments.filter((p) => p.status === 'confirmed')
  const fyTotal = confirmed.filter((p) => p.paidOn >= fyStart(today)).reduce((s, p) => s + p.amount, 0)
  const outstanding = charges.filter((c) => !c.advance).reduce((s, c) => s + c.balance, 0)
  const list = filter === 'pending' ? payments.filter((p) => p.status === 'pending') : payments

  return (
    <Page title={t('Payments')} eyebrow={t('Rent ledger')}>
      <Section>
        <div className="summary-card">
          <div className="card stat">
            <div className="k c-green">
              <Icon name="checkCircle" style={{ width: 16, height: 16 }} /> {t('Paid this FY')}
            </div>
            <div className="v num">{money(fyTotal)}</div>
          </div>
          <div className="card stat">
            <div className={`k ${outstanding > 0 ? 'c-orange' : ''}`}>
              <Icon name="calendar" style={{ width: 16, height: 16 }} /> {t('Outstanding')}
            </div>
            <div className="v num">{money(outstanding)}</div>
          </div>
        </div>
        <div className="card tight t-sub c2 center-text mt12" style={{ padding: '12px 16px' }}>
          <Icon name="star" style={{ width: 16, height: 16, display: 'inline', verticalAlign: '-3px', color: 'var(--green)' }} />{' '}
          {onTimeStreak(payments) > 0
            ? onTimeStreak(payments) === 1
              ? t('1 on-time payment in a row')
              : t('{n} on-time payments in a row', { n: onTimeStreak(payments) })
            : t('Your on-time record starts with your first confirmed payment')}
        </div>
      </Section>

      <Section>
        <Seg value={filter} onChange={setFilter} options={[{ value: 'all', label: t('All') }, { value: 'pending', label: t('Awaiting owner') }]} />
      </Section>

      <Section title={t('History')}>
        {list.length === 0 ? (
          <div className="card t-sub c2 center-text">{filter === 'pending' ? t('Nothing waiting for confirmation.') : t('No payments yet. Pay rent from the Home tab and it shows up here.')}</div>
        ) : (
          <div className="list icons">
            {list.map((p) => {
              const m = METHOD[p.method]
              return (
                <Row
                  key={p.id}
                  icon={m.icon}
                  iconBg={p.status === 'pending' ? 'var(--purple-fill)' : m.color}
                  title={p.months.map((mm) => fmt.month(mm)).join(', ')}
                  sub={`${fmt.date(p.paidOn)} · ${p.app ?? t(m.label)}${p.onTime ? '' : ` · ${t('Late')}`}`}
                  end={
                    <span className="stack" style={{ alignItems: 'flex-end', paddingTop: 0 }}>
                      <span className="num w6">{money(p.amount)}</span>
                      {p.status !== 'confirmed' && <Pill status={p.status} />}
                    </span>
                  }
                  chevron
                  to={`/payments/${p.id}`}
                />
              )
            })}
          </div>
        )}
      </Section>

      <Section title={t('Statements')} footer={t('Statements include every charge, payment and the owner’s PAN, ready for HRA and visa applications.')}>
        <div className="list icons">
          <Row icon="download" iconBg="var(--indigo)" title={t('Rent statement {fy}', { fy: fmt.fy(today) })} sub={t('Every confirmed payment · save as PDF')} chevron to="/payments/statement" />
          <Row icon="file" iconBg="var(--purple-fill)" title={t('Documents')} sub={t('Agreement and files from your owner')} chevron to="/documents" />
        </div>
      </Section>
    </Page>
  )
}
