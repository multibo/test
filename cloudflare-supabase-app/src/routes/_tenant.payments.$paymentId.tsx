import { createFileRoute, notFound } from '@tanstack/react-router'

import { Icon } from '@/components/icons'
import { Page, Pill, Row, Section, useToast } from '@/components/shell'
import { firstName, money } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { useTenantStore } from '@/lib/store'

export const Route = createFileRoute('/_tenant/payments/$paymentId')({
  component: Receipt,
})

function Receipt() {
  const { paymentId } = Route.useParams()
  const { payments, tenant } = useTenantStore()
  const toast = useToast()
  const { t, fmt } = useI18n()
  const p = payments.find((x) => x.id === paymentId)
  if (!p) throw notFound()
  const owner = tenant.owner
  const pending = p.status === 'pending'
  const rejected = p.status === 'rejected'

  async function share() {
    const verify = p!.verifyCode ? ` ${t('Check it at {url}', { url: `${window.location.origin}/verify/${p!.verifyCode}` })}` : ''
    const text = `${t('Rent receipt {no}: {amount} for {months}, paid to {owner}.', { no: p!.receiptNo, amount: money(p!.amount), months: p!.months.map((m) => fmt.month(m)).join(', '), owner: tenant.owner.name })}${verify}`
    if (navigator.share) {
      try {
        await navigator.share({ title: t('Rent receipt'), text })
      } catch {
        /* cancelled */
      }
    } else {
      await navigator.clipboard?.writeText(text)
      toast(t('Receipt details copied'))
    }
  }

  return (
    <Page title={pending ? t('Awaiting owner') : rejected ? t('Not confirmed') : t('Receipt')} eyebrow={p.receiptNo} back="/payments">
      <Section>
        <div className="receipt">
          <div className="center-text">
            <div className={`paid-check ${pending ? 'sent-check' : rejected ? 'rejected-check' : ''}`}>
              <Icon name={pending ? 'clock' : rejected ? 'x' : 'check'} />
            </div>
            <div className="amount money mt12" style={{ fontSize: 40, lineHeight: '46px', fontWeight: 700 }}>
              {money(p.amount)}
            </div>
            <div className="t-sub c2 mt8">{p.months.map((m) => fmt.month(m)).join(', ')}</div>
            <div className="mt12">
              <Pill status={p.status} />
            </div>
            {p.autoConfirmed && p.status === 'confirmed' && (
              <div className="t-foot c2 mt8">
                <Icon name="sparkle" style={{ width: 14, height: 14, verticalAlign: '-2px' }} /> {t('Confirmed instantly from your verified screenshot')}
              </div>
            )}
          </div>
          <div className="mt24">
            <div className="rc-line">
              <span>{t('Paid to')}</span>
              <span className="w6">{tenant.owner.name}</span>
            </div>
            <div className="rc-line">
              <span>{t('Paid by')}</span>
              <span className="w6">{tenant.fullName}</span>
            </div>
            <div className="rc-line">
              <span>{t('Property')}</span>
              <span className="w6" style={{ textAlign: 'right' }}>
                {tenant.unitLabel}, {tenant.propertyName}
              </span>
            </div>
            <div className="rc-line">
              <span>{t('Date')}</span>
              <span className="w6">{fmt.date(p.paidOn)}</span>
            </div>
            <div className="rc-line">
              <span>{t('Method')}</span>
              <span className="w6">{p.method === 'upi' ? `UPI · ${p.app ?? ''}` : p.method === 'bank' ? t('Bank transfer') : t('Cash')}</span>
            </div>
            {p.utr && (
              <div className="rc-line">
                <span>UTR</span>
                <span className="w6 num">{p.utr}</span>
              </div>
            )}
            {p.verifyCode && (
              <div className="rc-line">
                <span>{t('Verification code')}</span>
                <span className="w6 num">{p.verifyCode}</span>
              </div>
            )}
            {owner.pan && p.status === 'confirmed' && (
              <div className="rc-line">
                <span>{t('Owner’s PAN')}</span>
                <span className="w6 num">{owner.pan}</span>
              </div>
            )}
            {p.note && (
              <div className="rc-line">
                <span>{t('Note')}</span>
                <span className="w6" style={{ textAlign: 'right' }}>
                  {p.note}
                </span>
              </div>
            )}
            {!!p.lateFee && (
              <div className="rc-line">
                <span>{t('Late fee')}</span>
                <span className="w6 c-orange">{money(p.lateFee)}</span>
              </div>
            )}
          </div>
        </div>
      </Section>
      {p.screenshotUrl && (
        <Section className="no-print">
          <div className="list icons">
            <Row icon="image" iconBg="var(--purple-fill)" title={t('Payment screenshot')} sub={t('What you attached when reporting')} chevron href={p.screenshotUrl} />
          </div>
        </Section>
      )}
      {rejected ? (
        <Section footer={t('The amount is due again on your Home tab. Check with your owner before paying twice.')}>
          <div className="banner">
            <Icon name="alert" />
            <span className="grow">
              <b>{t('{owner} couldn’t find this payment in their bank', { owner: firstName(owner.name) })}</b>
              <span>{t('If you were charged, share the UTR or screenshot with them on WhatsApp.')}</span>
            </span>
          </div>
        </Section>
      ) : pending ? (
        <Section footer={t('The owner checks their bank and confirms. You’ll get a notification and this receipt becomes official.')}>
          <div className="wait-steps">
            <span className="ws done">
              <Icon name="check" /> {t('Paid')}
            </span>
            <i />
            <span className="ws now">
              <Icon name="clock" /> {t('Owner confirms')}
            </span>
            <i />
            <span className="ws">{t('Receipt')}</span>
          </div>
        </Section>
      ) : (
        <Section className="no-print" footer={t('Each receipt has a verification code your employer, bank or a visa office can check at /verify on this site.')}>
          <div className="btn-row">
            <button className="btn md" onClick={share}>
              <Icon name="share" /> {t('Share')}
            </button>
            <button className="btn md tinted" onClick={() => window.print()}>
              <Icon name="download" /> {t('Save PDF')}
            </button>
          </div>
        </Section>
      )}
    </Page>
  )
}
