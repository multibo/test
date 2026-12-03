import { createFileRoute } from '@tanstack/react-router'

import { Icon } from '@/components/icons'
import { Page, Section } from '@/components/shell'
import { VerifyForm } from '@/components/verify-form'
import { money } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { verifyReceipt } from '@/lib/session.functions'

/** Public check of a receipt's verification code. Shows only what's printed on the receipt, with the tenant's initials. */
export const Route = createFileRoute('/verify/$code')({
  loader: ({ params }) => verifyReceipt({ data: { code: params.code.replace(/[^a-z0-9]/gi, '').slice(0, 20) } }),
  head: () => ({ meta: [{ title: 'Receipt check · pOS' }, { name: 'robots', content: 'noindex' }] }),
  component: VerifyReceipt,
})

const METHOD = { upi: 'UPI', bank: 'Bank transfer', cash: 'Cash' } as const

function VerifyReceipt() {
  const r = Route.useLoaderData()
  const { code } = Route.useParams()
  const { t, fmt } = useI18n()

  if (!r)
    return (
      <Page title={t('Not verified')} eyebrow={t('Code {code}', { code: code.toUpperCase() })} tabs={false}>
        <Section>
          <div className="card center-text verify-miss">
            <span className="verify-miss-ic">
              <Icon name="alert" />
            </span>
            <b className="t-headline mt12" style={{ display: 'block' }}>
              {t('We couldn’t find a confirmed receipt with this code')}
            </b>
            <p className="t-sub c2 mt8">{t('Check the code for typos. A payment only gets a code once the owner confirms it, so a receipt still awaiting confirmation won’t verify yet.')}</p>
          </div>
        </Section>
        <Section title={t('Try another code')}>
          <VerifyForm initial={code.toUpperCase()} />
        </Section>
      </Page>
    )

  return (
    <Page title={t('Receipt verified')} eyebrow={r.receiptNo} tabs={false}>
      <Section>
        <div className="receipt card verify-card">
          <div className="center-text">
            <span className="pill green verify-badge">
              <Icon name="shield" style={{ width: 14, height: 14 }} /> {t('Genuine pOS receipt')}
            </span>
            <div className="amount money mt12" style={{ fontSize: 40, lineHeight: '46px', fontWeight: 700 }}>
              {money(r.amount)}
            </div>
            <div className="t-sub c2 mt8">{t('Rent for {months}', { months: r.months.map((m) => fmt.month(m)).join(', ') })}</div>
          </div>
          <div className="mt24">
            <div className="rc-line">
              <span>{t('Receipt no.')}</span>
              <span className="w6 num">{r.receiptNo}</span>
            </div>
            <div className="rc-line">
              <span>{t('Paid to')}</span>
              <span className="w6">{r.ownerName}</span>
            </div>
            <div className="rc-line">
              <span>{t('Paid by')}</span>
              <span className="w6">{r.tenantName || '—'}</span>
            </div>
            <div className="rc-line">
              <span>{t('Property')}</span>
              <span className="w6" style={{ textAlign: 'right' }}>
                {r.property}
              </span>
            </div>
            <div className="rc-line">
              <span>{t('Paid on')}</span>
              <span className="w6">{fmt.date(r.paidOn)}</span>
            </div>
            <div className="rc-line">
              <span>{t('Method')}</span>
              <span className="w6">{t(METHOD[r.method])}</span>
            </div>
            {r.confirmedAt && (
              <div className="rc-line">
                <span>{t('Confirmed by owner')}</span>
                <span className="w6">
                  {fmt.date(r.confirmedAt)}, {fmt.time(r.confirmedAt)}
                </span>
              </div>
            )}
          </div>
        </div>
      </Section>
      <Section footer={t('This page shows what the owner confirmed in pOS. The tenant’s name is shortened for privacy.')}>
        <VerifyForm />
      </Section>
    </Page>
  )
}
