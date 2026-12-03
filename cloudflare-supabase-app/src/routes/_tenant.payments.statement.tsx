import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { Icon } from '@/components/icons'
import { Page, Section, Seg } from '@/components/shell'
import { fyLabel, fyStart, money } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { useTenantStore } from '@/lib/store'

/**
 * Printable rent statement for one Indian financial year (April–March): every confirmed payment with its receipt
 * number and verification code, plus the owner's PAN when it's on file. "Save PDF" uses the browser's print dialog.
 */
export const Route = createFileRoute('/_tenant/payments/statement')({
  validateSearch: z.object({ fy: z.coerce.number().int().min(2000).max(2100).optional() }),
  head: () => ({ meta: [{ title: 'Rent statement · pOS Tenant' }] }),
  component: Statement,
})

const METHOD = { upi: 'UPI', bank: 'Bank transfer', cash: 'Cash' } as const

function Statement() {
  const { payments, tenant, today } = useTenantStore()
  const navigate = Route.useNavigate()
  const { t, fmt } = useI18n()
  const { fy } = Route.useSearch()
  const currentStart = Number(fyStart(today).slice(0, 4))
  const start = fy ?? currentStart
  const from = `${start}-04-01`
  const to = `${start + 1}-03-31`
  const rows = payments.filter((p) => p.status === 'confirmed' && p.paidOn >= from && p.paidOn <= to).sort((a, b) => a.paidOn.localeCompare(b.paidOn))
  const total = rows.reduce((s, p) => s + p.amount, 0)
  const years = [currentStart, currentStart - 1, currentStart - 2]

  return (
    <Page title={t('Rent statement')} eyebrow={fmt.fy(from)} back="/payments">
      <Section className="no-print">
        <Seg value={String(start)} onChange={(v) => navigate({ search: { fy: Number(v) }, replace: true })} options={years.map((y) => ({ value: String(y), label: fyLabel(`${y}-04-01`).replace('FY ', '') }))} />
      </Section>

      <Section>
        <div className="card receipt statement">
          <div className="between">
            <span>
              <b className="t-headline" style={{ display: 'block' }}>
                {t('Rent paid')} · {fmt.fy(from)}
              </b>
              <span className="t-foot c2">
                {fmt.date(from)} – {fmt.date(to)}
              </span>
            </span>
            <span className="money t-title2">{money(total)}</span>
          </div>
          <div className="mt16">
            <div className="rc-line">
              <span>{t('Tenant')}</span>
              <span className="w6">{tenant.fullName}</span>
            </div>
            <div className="rc-line">
              <span>{t('Property')}</span>
              <span className="w6" style={{ textAlign: 'right' }}>
                {tenant.unitLabel}, {tenant.propertyName}
                {tenant.propertyAddress && <span className="t-foot c2" style={{ display: 'block', fontWeight: 400 }}>{tenant.propertyAddress}</span>}
              </span>
            </div>
            <div className="rc-line">
              <span>{t('Owner')}</span>
              <span className="w6">{tenant.owner.name}</span>
            </div>
            <div className="rc-line">
              <span>{t('Owner’s PAN')}</span>
              <span className="w6 num">{tenant.owner.pan || t('Not provided')}</span>
            </div>
          </div>
        </div>
      </Section>

      <Section title={t('Payments')}>
        {rows.length === 0 ? (
          <div className="card t-sub c2 center-text">{t('No confirmed payments in {fy}.', { fy: fmt.fy(from) })}</div>
        ) : (
          <div className="list">
            {rows.map((p) => (
              <div className="row statement-row" key={p.id}>
                <span className="grow">
                  <span className="title" style={{ display: 'block' }}>
                    {p.months.map((m) => fmt.month(m, true)).join(', ')} · {money(p.amount)}
                  </span>
                  <span className="sub" style={{ display: 'block', whiteSpace: 'normal' }}>
                    {fmt.date(p.paidOn)} · {t(METHOD[p.method])}
                    {p.utr ? ` · UTR ${p.utr}` : ''} · {p.receiptNo}
                    {p.verifyCode ? ` · ${t('Code')} ${p.verifyCode}` : ''}
                  </span>
                </span>
              </div>
            ))}
            <div className="row total" style={{ fontWeight: 600 }}>
              <span className="grow">{t('Total paid')}</span>
              <span className="money">{money(total)}</span>
            </div>
          </div>
        )}
      </Section>

      <Section className="no-print" footer={t('Anyone can check a receipt code at /verify on this site. Owners with a PAN on file have it printed here for HRA claims over ₹1 lakh a year.')}>
        <button className="btn tinted" onClick={() => window.print()} disabled={!rows.length}>
          <Icon name="download" /> {t('Save as PDF')}
        </button>
      </Section>
    </Page>
  )
}
