import { createFileRoute } from '@tanstack/react-router'

import { Icon } from '@/components/icons'
import { Col, Columns, Page, Row, Section } from '@/components/shell'
import { dateLabel, firstName, money, monthLabel, ordinal, today, waLink } from '@/lib/format'
import { useTenantStore } from '@/lib/store'
import { askOwner } from '@/lib/tenant.functions'
import { useAction } from '@/lib/use-action'

export const Route = createFileRoute('/_tenant/lease')({
  component: LeasePage,
})

function LeasePage() {
  const { lease, tenant, meterReadings } = useTenantStore()
  const { run, busy } = useAction()
  const now = today()
  const total = Math.max(1, Date.parse(lease.end) - Date.parse(lease.start))
  const done = Math.min(1, Math.max(0, (Date.parse(now) - Date.parse(lease.start)) / total))
  const monthsLeft = Math.max(0, Math.round((Date.parse(lease.end) - Date.parse(now)) / (30.44 * 864e5)))
  const max = Math.max(1, ...meterReadings.map((m) => m.units))
  const latest = meterReadings.at(-1)
  const owner = firstName(tenant.owner.name)
  const nextRent = Math.round(lease.rent * (1 + lease.escalationPct / 100))
  const lockInOver = lease.lockInEnd ? lease.lockInEnd < now : false

  const noticeText = `Hi ${owner}, this is ${tenant.fullName} from ${tenant.unitLabel}. As per our agreement, I'm giving ${lease.noticeMonths} month${lease.noticeMonths === 1 ? '' : 's'} notice to vacate. My last day will be ___. Please let me know a convenient time for the move-out inspection. Thank you.`

  return (
    <Page title="Lease" eyebrow={`${tenant.unitLabel} · ${tenant.propertyName}`} back="/more" wide>
      <Columns>
        <Col>
          <Section>
            <div className="card">
              <div className="between">
                <span className="t-sub w6 c2">Agreement</span>
                {lease.signed ? (
                  <span className="pill green">
                    <Icon name="check" style={{ width: 14, height: 14 }} /> Signed
                  </span>
                ) : (
                  <span className="pill orange">Not signed yet</span>
                )}
              </div>
              <div className="t-title2 mt8">
                {dateLabel(lease.start)} – {dateLabel(lease.end)}
              </div>
              <div className="lease-meter" aria-label={`${Math.round(done * 100)}% of the lease done`}>
                <i style={{ width: `${done * 100}%` }} />
              </div>
              <div className="t-foot c2 mt8">{lease.end < now ? 'The lease term has ended. Talk to your owner about renewing.' : `${monthsLeft} month${monthsLeft === 1 ? '' : 's'} left`}</div>
            </div>
          </Section>

          <Section>
            <div className="summary-card">
              <div className="card stat">
                <div className="k">Rent</div>
                <div className="v num">{money(lease.rent)}</div>
              </div>
              <div className="card stat">
                <div className="k">Maintenance</div>
                <div className="v num">{money(lease.maintenance)}</div>
              </div>
              <div className="card stat">
                <div className="k">Deposit held</div>
                <div className="v num">{money(lease.depositHeld)}</div>
              </div>
              <div className="card stat">
                <div className="k">Due every month</div>
                <div className="v num">{ordinal(lease.dueDay)}</div>
              </div>
            </div>
          </Section>

          <Section footer={lease.nextEscalation && lease.escalationPct > 0 ? `From ${dateLabel(lease.nextEscalation)} your rent becomes ${money(nextRent)} (+${lease.escalationPct}%).` : undefined}>
            <div className="list icons">
              <Row icon="calendar" iconBg="var(--indigo)" title="Next increase" value={lease.nextEscalation && lease.escalationPct > 0 ? dateLabel(lease.nextEscalation) : 'None scheduled'} />
              <Row icon="clock" iconBg="var(--orange)" title="Late fee" value={lease.lateFeePerDay > 0 ? `${money(lease.lateFeePerDay)}/day after ${lease.graceDays} days` : 'None'} />
              {lease.lockInEnd && <Row icon="lock" iconBg="var(--gray-text)" title={lockInOver ? 'Lock-in ended' : 'Lock-in ends'} value={dateLabel(lease.lockInEnd)} />}
              <Row icon="logout" iconBg="var(--red-fill)" title="Notice period" value={`${lease.noticeMonths} month${lease.noticeMonths === 1 ? '' : 's'}`} />
            </div>
          </Section>

          {lease.clauses.length > 0 && (
            <Section title="Key clauses">
              <div className="list">
                {lease.clauses.map((c) => (
                  <div className="row" key={c.title} style={{ alignItems: 'flex-start' }}>
                    <span className="grow">
                      <span className="title w6" style={{ display: 'block', fontSize: 16 }}>
                        {c.title}
                      </span>
                      <span className="t-sub c2" style={{ display: 'block', whiteSpace: 'normal' }}>
                        {c.text}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </Col>
        <Col>
          <Section title="Electricity" footer={`Billed at ₹${lease.electricityRate} a unit from your sub-meter. Your owner adds each month’s reading, and it appears on that month’s bill.`}>
            {latest ? (
              <div className="card">
                <div className="between">
                  <span>
                    <span className="t-foot c2 w6" style={{ display: 'block' }}>
                      {monthLabel(latest.month)}
                    </span>
                    <span className="t-title2 num">{latest.units} units</span>
                  </span>
                  <span className="t-headline num">{money(latest.units * lease.electricityRate)}</span>
                </div>
                {meterReadings.length > 1 && (
                  <div className="usage-bars" aria-hidden="true">
                    {meterReadings.map((m, i) => (
                      <span key={m.month} className={i === meterReadings.length - 1 ? 'cur' : ''}>
                        <i style={{ height: `${Math.max(4, (m.units / max) * 70)}px` }} />
                        {monthLabel(m.month, true)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="card t-sub c2 center-text">No meter readings yet.</div>
            )}
          </Section>

          <Section title="Moving out or staying on" footer={`Send notice opens WhatsApp with a drafted message to ${owner}. Request renewal lets ${owner} know in pOS that you’d like to stay.`}>
            <div className="btn-row">
              <a className="btn md whatsapp" href={waLink(tenant.owner.phone, noticeText)} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                <Icon name="chat" /> Send notice
              </a>
              <button
                className="btn md tinted"
                disabled={busy}
                onClick={() => run(() => askOwner({ data: { kind: 'renewal' } }), { success: `Renewal request sent to ${owner}`, icon: 'send', refresh: false })}
              >
                Request renewal
              </button>
            </div>
          </Section>
        </Col>
      </Columns>
    </Page>
  )
}
