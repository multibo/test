import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import { Page, Pill, Row, Section, Sheet, useToast } from '@/components/shell'
import { dateLabel, firstName, money, waLink } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { confirmPayment, getOwnerPayment, rejectPayment, undoAutoConfirm } from '@/lib/owner.functions'
import { useAction } from '@/lib/use-action'

export const Route = createFileRoute('/owner/payments/$paymentId')({
  loader: ({ params }) => getOwnerPayment({ data: { paymentId: params.paymentId } }),
  component: OwnerPayment,
})

function OwnerPayment() {
  const { payment: p, unitLabel, unitId, propertyName, tenantName, tenantPhone } = Route.useLoaderData()
  const { run, busy } = useAction()
  const { t, fmt } = useI18n()
  const toast = useToast()
  const [reject, setReject] = useState(false)
  const [reason, setReason] = useState('')
  const pending = p.status === 'pending'
  const rejected = p.status === 'rejected'
  const canUndo = p.status === 'confirmed' && !!p.autoConfirmed
  const checks = p.checks
  const checkLines = checks
    ? [
        { ok: checks.screenshot, label: t('Looks like a payment screenshot') },
        { ok: checks.success, label: t('Payment shows as successful') },
        { ok: checks.amountMatch, label: t('Amount matches'), note: checks.readAmount && !checks.amountMatch ? money(checks.readAmount) : undefined },
        { ok: checks.payeeMatch, label: t('Paid to you'), note: checks.readPayee && !checks.payeeMatch ? checks.readPayee : undefined },
        { ok: checks.utrMatch, label: t('UTR matches the screenshot') },
        { ok: checks.utrUnique, label: t('UTR not used before') },
      ]
    : []
  const months = p.months.map((m) => fmt.month(m)).join(', ')

  async function share() {
    const verify = p.verifyCode ? ` ${t('Verify at {url}', { url: `${window.location.origin}/verify/${p.verifyCode}` })}` : ''
    const text = `${t('Rent receipt {no}: {amount} for {months} from {tenant}, {flat}.', { no: p.receiptNo, amount: money(p.amount), months, tenant: tenantName, flat: unitLabel })}${verify}`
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
    <Page title={pending ? t('Check this payment') : rejected ? t('Rejected') : t('Receipt')} eyebrow={p.receiptNo} back="/owner/payments">
      <Section>
        <div className="receipt">
          <div className="center-text">
            <div className={`paid-check ${pending ? 'sent-check' : rejected ? 'rejected-check' : ''}`}>
              <Icon name={pending ? 'clock' : rejected ? 'x' : 'check'} />
            </div>
            <div className="amount money mt12" style={{ fontSize: 40, lineHeight: '46px', fontWeight: 700 }}>
              {money(p.amount)}
            </div>
            <div className="t-sub c2 mt8">{months}</div>
            <div className="mt12">
              <Pill status={p.status} label={pending ? t('Waiting for you') : undefined} />
            </div>
          </div>
          <div className="mt24">
            <div className="rc-line">
              <span>{t('From')}</span>
              <span className="w6">{tenantName}</span>
            </div>
            <div className="rc-line">
              <span>{t('Flat')}</span>
              <span className="w6" style={{ textAlign: 'right' }}>
                {unitLabel}, {propertyName}
              </span>
            </div>
            <div className="rc-line">
              <span>{t('Paid on')}</span>
              <span className="w6">{dateLabel(p.paidOn)}</span>
            </div>
            <div className="rc-line">
              <span>{t('Method')}</span>
              <span className="w6">{p.method === 'upi' ? `UPI${p.app ? ` · ${p.app}` : ''}` : p.method === 'bank' ? t('Bank transfer') : t('Cash')}</span>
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
            {p.note && (
              <div className="rc-line">
                <span>{t('Note')}</span>
                <span className="w6" style={{ textAlign: 'right' }}>
                  {p.note}
                </span>
              </div>
            )}
          </div>
        </div>
      </Section>

      {checks && (
        <Section
          className="no-print"
          title={t('Smart check')}
          footer={
            p.autoConfirmed
              ? t('Every check passed, so autopilot confirmed it and issued the receipt. If the money isn’t in your bank, undo it below.')
              : checks.verified
                ? t('Every check passed. It’s still worth a glance at your bank before confirming.')
                : t('Some checks didn’t pass, so check your bank carefully before confirming.')
          }
        >
          <div className={`banner ${checks.verified ? 'green' : 'orange'}`}>
            <Icon name={checks.verified ? 'shield' : 'alert'} />
            <span className="grow">
              <b>{p.autoConfirmed ? t('Confirmed automatically') : checks.verified ? t('Screenshot checks out') : t('Needs a closer look')}</b>
              <span>{t('{n} of {total} checks passed', { n: checkLines.filter((c) => c.ok).length, total: checkLines.length })}</span>
            </span>
          </div>
          <div className="list checks mt8">
            {checkLines.map((c) => (
              <div key={c.label} className={`check-line ${c.ok ? 'ok' : 'bad'}`}>
                <Icon name={c.ok ? 'checkCircle' : 'x'} />
                <span>{c.label}</span>
                {c.note && <span className="c2">{c.note}</span>}
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section className="no-print">
        <div className="list icons">
          {p.screenshotUrl && <Row icon="image" iconBg="var(--purple-fill)" title={t('Payment screenshot')} sub={t('Attached by the tenant')} chevron href={p.screenshotUrl} />}
          <Row icon="home" iconBg="var(--accent-fill)" title={unitLabel} sub={t('Bills, lease and documents')} chevron to={`/owner/units/${unitId}`} />
          {tenantPhone && <Row icon="chat" iconBg="var(--green-fill)" title={t('Message {name}', { name: firstName(tenantName) })} sub={t('On WhatsApp')} chevron href={waLink(tenantPhone, `${t('Hi {name}, about your payment of {amount}', { name: firstName(tenantName), amount: money(p.amount) })}${p.utr ? ` (UTR ${p.utr})` : ''}: `)} />}
        </div>
      </Section>

      {pending ? (
        <Section className="no-print" footer={p.utr ? t('Find {amount} with UTR ending {utr} in your bank or UPI app first. Confirming issues {name} an official receipt.', { amount: money(p.amount), utr: p.utr.slice(-4), name: firstName(tenantName) }) : t('Find {amount} in your bank or UPI app first. Confirming issues {name} an official receipt.', { amount: money(p.amount), name: firstName(tenantName) })}>
          <div className="btn-row">
            <button className="btn md" disabled={busy} onClick={() => void run(() => confirmPayment({ data: { paymentId: p.id } }), { success: t('Confirmed. Receipt sent.') })}>
              <Icon name="check" /> {t('I received it')}
            </button>
            <button className="btn md gray" disabled={busy} onClick={() => setReject(true)}>
              {t('Not received')}
            </button>
          </div>
        </Section>
      ) : rejected ? (
        <Section footer={t('{name} was told and the amount is due again on their bill.', { name: firstName(tenantName) })}>
          <div className="banner">
            <Icon name="alert" />
            <span className="grow">
              <b>{t('You marked this as not received')}</b>
              <span>{t('If the money arrives later, record it from the flat’s page so the receipt is issued.')}</span>
            </span>
          </div>
        </Section>
      ) : (
        <Section className="no-print" footer={t('Anyone with the verification code can check this receipt at /verify on this site.')}>
          <div className="btn-row">
            <button className="btn md" onClick={() => void share()}>
              <Icon name="share" /> {t('Share')}
            </button>
            <button className="btn md tinted" onClick={() => window.print()}>
              <Icon name="download" /> {t('Save PDF')}
            </button>
          </div>
          {p.verifyCode && (
            <Link to="/verify/$code" params={{ code: p.verifyCode }} className="btn plain mt8" style={{ textDecoration: 'none' }}>
              {t('Open public verification page')}
            </Link>
          )}
          {canUndo && (
            <button className="btn plain mt8" style={{ color: 'var(--red-text)' }} disabled={busy} onClick={() => setReject(true)}>
              {t('Not in my bank · undo')}
            </button>
          )}
        </Section>
      )}

      <Sheet title={t('Payment not received')} open={reject} onClose={() => setReject(false)}>
        <Section footer={canUndo ? t('The receipt is withdrawn, {name} is told, and the months go back to unpaid.', { name: firstName(tenantName) }) : t('{name} gets a notification, and the months go back to unpaid.', { name: firstName(tenantName) })}>
          <div className="list">
            <div className="field stack">
              <label htmlFor="reject-why">{t('What should they know? (optional)')}</label>
              <textarea id="reject-why" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('e.g. I can’t see this UTR in my HDFC account')} maxLength={300} />
            </div>
          </div>
          <button
            className="btn mt16"
            style={{ background: 'var(--red-fill)' }}
            disabled={busy}
            onClick={async () => {
              const ok = await run(() => (canUndo ? undoAutoConfirm({ data: { paymentId: p.id, reason: reason.trim() } }) : rejectPayment({ data: { paymentId: p.id, reason: reason.trim() } })), { success: t('{name} has been told', { name: firstName(tenantName) }), icon: 'alert' })
              if (ok) setReject(false)
            }}
          >
            {t('Mark as not received')}
          </button>
        </Section>
      </Sheet>
    </Page>
  )
}
