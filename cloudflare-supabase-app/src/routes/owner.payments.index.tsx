import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import { RecordPaymentSheet, payableUnits } from '@/components/owner/sheets'
import { Empty, Page, Pill, Row, Section, Seg } from '@/components/shell'
import { money } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { confirmVerified } from '@/lib/owner.functions'
import { useOwner } from '@/lib/owner-store'
import { useAction } from '@/lib/use-action'

export const Route = createFileRoute('/owner/payments/')({
  component: OwnerPayments,
})

type View = 'pending' | 'confirmed' | 'all'

function OwnerPayments() {
  const { payments, properties, collectedThisFy, collectedThisMonth, today } = useOwner()
  const { t, fmt } = useI18n()
  const pendingCount = payments.filter((p) => p.status === 'pending').length
  const [view, setView] = useState<View>(pendingCount ? 'pending' : 'confirmed')
  const [record, setRecord] = useState(false)
  const { run, busy } = useAction()
  const verified = payments.filter((p) => p.status === 'pending' && p.checks?.verified)
  const list = payments.filter((p) => view === 'all' || p.status === view)

  // Group by month paid, newest first.
  const groups = new Map<string, typeof list>()
  for (const p of list) {
    const k = p.paidOn.slice(0, 7)
    groups.set(k, [...(groups.get(k) ?? []), p])
  }

  return (
    <Page
      title={t('Payments')}
      eyebrow={t('Rent received')}
      right={
        <button type="button" className="circle-btn accent" aria-label={t('Record a payment')} onClick={() => setRecord(true)}>
          <Icon name="plus" />
        </button>
      }
    >
      <Section>
        <div className="stats">
          <div className="stat">
            <div className="k">
              <Icon name="calendar" /> {fmt.month(today.slice(0, 7), true)}
            </div>
            <div className="v money">{money(collectedThisMonth)}</div>
          </div>
          <div className="stat">
            <div className="k">
              <Icon name="receipt" /> {fmt.fy(today)}
            </div>
            <div className="v money">{money(collectedThisFy)}</div>
          </div>
        </div>
      </Section>

      <Section>
        <Seg<View>
          value={view}
          onChange={setView}
          options={[
            { value: 'pending', label: `${t('To confirm')}${pendingCount ? ` · ${pendingCount}` : ''}` },
            { value: 'confirmed', label: t('Confirmed') },
            { value: 'all', label: t('All') },
          ]}
        />
      </Section>

      {view === 'pending' && verified.length > 0 && (
        <Section footer={t('These screenshots show a successful payment of the exact amount to you, with a new UTR.')}>
          <button
            className="btn"
            disabled={busy}
            onClick={() => void run(() => confirmVerified(), { success: t('Confirmed. Receipts sent.'), icon: 'checkCircle' })}
          >
            <Icon name="sparkle" /> {verified.length === 1 ? t('Confirm 1 verified payment') : t('Confirm {n} verified payments', { n: verified.length })}
          </button>
        </Section>
      )}

      {list.length === 0 ? (
        <Section>
          <div className="card">
            <Empty
              icon={view === 'pending' ? 'checkCircle' : 'receipt'}
              title={view === 'pending' ? t('Nothing to confirm') : t('No payments yet')}
              text={view === 'pending' ? t('When a tenant pays by UPI and reports it, it shows up here for you to check against your bank.') : t('Payments your tenants report, and cash you record, appear here with their receipts.')}
            />
          </div>
        </Section>
      ) : (
        [...groups.entries()].map(([month, items]) => (
          <Section key={month} title={fmt.month(month)}>
            <div className="list">
              {items.map((p) => (
                <Row
                  key={p.id}
                  avatar={p.tenantName}
                  title={money(p.amount)}
                  sub={`${p.tenantName} · ${p.unitLabel} · ${fmt.date(p.paidOn, true)}`}
                  end={<Pill status={p.status} label={p.status === 'pending' ? (p.checks?.verified ? t('Verified') : t('To confirm')) : p.autoConfirmed ? t('Auto') : undefined} />}
                  chevron
                  to={`/owner/payments/${p.id}`}
                />
              ))}
            </div>
          </Section>
        ))
      )}

      <RecordPaymentSheet open={record} onClose={() => setRecord(false)} units={payableUnits(properties)} />
    </Page>
  )
}
