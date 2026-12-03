import { Link, createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import { Field, toInt } from '@/components/owner/field'
import { ACTIVITY_KIND } from '@/components/owner/activity'
import { RecordPaymentSheet } from '@/components/owner/sheets'
import { Avatar, Col, Columns, Empty, Page, Pill, Row, Section, Seg, Sheet, ToggleRow, useToast } from '@/components/shell'
import { addDays, addMonths, dateLabel, dueDateFor, firstName, monthLabel, money, monthOf, ordinal, waLink } from '@/lib/format'
import { shrinkImage } from '@/lib/image'
import { addChargeLine, addMeterReading, deleteUnit, endTenancy, getOwnerUnit, newInviteCode, readMeterPhoto, renewNow, setRenewal, uploadOwnerDocument } from '@/lib/owner.functions'
import type { MeterReading } from '@/lib/types'
import { formData, useAction } from '@/lib/use-action'

export const Route = createFileRoute('/owner/units/$unitId/')({
  loader: ({ params }) => getOwnerUnit({ data: { unitId: params.unitId } }),
  component: UnitDetail,
})

type SheetName = null | 'pay' | 'meter' | 'charge' | 'doc' | 'end' | 'delete' | 'renew'

function UnitDetail() {
  const { unit, property, lease, tenant, charges, payments, documents, meterReadings, events, renewal, today } = Route.useLoaderData()
  const navigate = useNavigate()
  const router = useRouter()
  const toast = useToast()
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])
  const { run, busy } = useAction()
  const [sheet, setSheet] = useState<SheetName>(null)
  const close = () => setSheet(null)
  const dueNow = charges.filter((c) => !c.advance)
  const outstanding = dueNow.reduce((s, c) => s + c.balance, 0)
  const inviteUrl = `${origin}/join/${unit.inviteCode}`
  const inviteText = `You’re invited to pay rent and report repairs for ${unit.label}, ${property.name} on pOS. Open this link on your phone to join: ${inviteUrl}`
  const leaseEnded = lease.end < today
  const renewsAuto = renewal.autoRenew && renewal.autopilotOn
  const canRenewNow = !!tenant && lease.end <= addDays(today, 90)

  async function shareInvite() {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Join ${unit.label} on pOS`, text: inviteText })
        return
      } catch {
        /* cancelled */
      }
    }
    await navigator.clipboard?.writeText(inviteUrl)
    toast('Invite link copied', 'share')
  }

  return (
    <Page
      title={unit.label}
      eyebrow={property.name}
      back="/owner/properties"
      wide
      right={
        <Link to="/owner/units/$unitId/edit" params={{ unitId: unit.id }} className="circle-btn glass" aria-label="Edit lease">
          <Icon name="fileSignature" />
        </Link>
      }
    >
      <Columns>
        <Col>
          {tenant ? (
            <Section>
              <div className="card center-text" style={{ paddingTop: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <Avatar name={tenant.name} size="lg" />
                </div>
                <h2 className="t-title2 mt12">{tenant.name}</h2>
                <p className="t-sub c2">
                  Tenant since {unit.tenantSince ? dateLabel(unit.tenantSince) : dateLabel(lease.start)} · {tenant.email}
                </p>
                <div className="btn-row mt16" style={{ justifyContent: 'center' }}>
                  <a className="btn md tinted" href={`tel:${tenant.phone}`} style={{ textDecoration: 'none' }}>
                    <Icon name="phone" /> Call
                  </a>
                  <a className="btn md whatsapp" href={waLink(tenant.phone, `Hi ${firstName(tenant.name)}, `)} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                    <Icon name="chat" /> WhatsApp
                  </a>
                </div>
              </div>
            </Section>
          ) : (
            <Section footer="The link works once. When your tenant opens it and signs in, they’re linked to this flat and their first bill is created.">
              <div className="card invite-share">
                <div className="hstack" style={{ gap: 12, alignItems: 'center' }}>
                  <span className="icon-sq" style={{ background: 'var(--green-fill)', width: 44, height: 44, borderRadius: 13 }}>
                    <Icon name="mail" />
                  </span>
                  <span className="grow">
                    <b className="t-headline" style={{ display: 'block' }}>
                      Invite your tenant
                    </b>
                    <span className="t-foot c2">Send this link on WhatsApp or SMS</span>
                  </span>
                </div>
                <div className="invite-code mt12">
                  <span className="num">{unit.inviteCode}</span>
                  <span className="t-foot c2 ellipsis">{inviteUrl}</span>
                </div>
                <div className="btn-row mt12">
                  <a className="btn md whatsapp" href={`https://wa.me/?text=${encodeURIComponent(inviteText)}`} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                    WhatsApp
                  </a>
                  <button className="btn md tinted" onClick={() => void shareInvite()}>
                    <Icon name="share" /> Share
                  </button>
                </div>
                <button
                  className="btn plain mt8"
                  disabled={busy}
                  onClick={() => void run(() => newInviteCode({ data: { unitId: unit.id } }), { success: 'New link created. The old one no longer works.', icon: 'lock' })}
                >
                  Make a new link
                </button>
              </div>
            </Section>
          )}

          {tenant && (
            <Section
              title="Bills"
              action={
                <button type="button" className="link" onClick={() => setSheet('pay')}>
                  Record payment
                </button>
              }
              footer={outstanding > 0 ? `${money(outstanding)} due now.` : 'Nothing due right now.'}
            >
              {charges.length === 0 ? (
                <div className="card t-sub c2 center-text">The first bill appears in {monthLabel(unit.billingStart)}.</div>
              ) : (
                <div className="list">
                  {charges
                    .slice()
                    .reverse()
                    .map((c) => (
                      <Row
                        key={c.id}
                        title={`${monthLabel(c.month)}${c.advance ? ' · ahead' : ''}`}
                        sub={c.lines.map((l) => `${l.label.split(' ·')[0]} ${money(l.amount)}`).join(' · ')}
                        value={c.balance > 0 && c.balance !== c.amount ? `${money(c.balance)} left` : money(c.amount)}
                        end={<Pill status={c.status} label={c.status === 'pending' ? 'To confirm' : undefined} />}
                      />
                    ))}
                </div>
              )}
              <div className="btn-row mt12">
                <button className="btn md tinted" onClick={() => setSheet('meter')}>
                  <Icon name="zap" /> Meter reading
                </button>
                <button className="btn md tinted" onClick={() => setSheet('charge')}>
                  <Icon name="plus" /> Extra charge
                </button>
              </div>
            </Section>
          )}

          {payments.length > 0 && (
            <Section title="Payments">
              <div className="list">
                {payments.slice(0, 6).map((p) => (
                  <Row
                    key={p.id}
                    title={money(p.amount)}
                    sub={`${dateLabel(p.paidOn)} · ${p.months.map((m) => monthLabel(m, true)).join(', ')}`}
                    end={<Pill status={p.status} label={p.status === 'pending' ? 'To confirm' : undefined} />}
                    chevron
                    to={`/owner/payments/${p.id}`}
                  />
                ))}
              </div>
            </Section>
          )}

          {meterReadings.length > 0 && (
            <Section title="Electricity" footer={`Billed at ₹${lease.electricityRate} a unit.`}>
              <div className="list">
                {meterReadings
                  .slice()
                  .reverse()
                  .map((m) => (
                    <Row key={m.month} icon="zap" iconBg="var(--teal)" title={monthLabel(m.month)} value={`${m.units} units · ${money(m.units * lease.electricityRate)}`} />
                  ))}
              </div>
            </Section>
          )}
        </Col>
        <Col>
          <Section
            title="Lease"
            action={
              <Link to="/owner/units/$unitId/edit" params={{ unitId: unit.id }}>
                Edit
              </Link>
            }
          >
            <div className="list">
              <Row title="Rent" value={`${money(lease.rent)}${lease.maintenance ? ` + ${money(lease.maintenance)}` : ''}`} />
              <Row title="Due" value={`${ordinal(lease.dueDay)} of each month`} />
              <Row title="Lease" value={`${dateLabel(lease.start)} – ${dateLabel(lease.end)}`} end={leaseEnded ? <Pill status="overdue" label="Ended" /> : undefined} />
              <Row title="Deposit held" value={money(lease.depositHeld)} />
              {lease.escalationPct > 0 && lease.nextEscalation && <Row title="Next increase" value={`${lease.escalationPct}% on ${dateLabel(lease.nextEscalation)}`} />}
              <Row title="Notice period" value={`${lease.noticeMonths} month${lease.noticeMonths === 1 ? '' : 's'}`} />
            </div>
          </Section>

          {tenant && (
            <Section
              title="Renewal"
              action={
                <button type="button" className="link" onClick={() => setSheet('renew')}>
                  Change
                </button>
              }
              footer={
                renewsAuto
                  ? `Autopilot renews it a week before it ends. ${firstName(tenant.name)} is told 30 days ahead.`
                  : !renewal.autopilotOn
                    ? 'Automatic renewals are off for all flats (Autopilot). Renew it yourself, or turn them on.'
                    : 'This flat won’t renew on its own. Renew it yourself when you’ve agreed the next term.'
              }
            >
              <div className="list icons">
                <Row
                  icon="renew"
                  iconBg={renewsAuto ? 'var(--indigo)' : 'var(--gray-text)'}
                  title={renewsAuto ? `Renews on ${dateLabel(renewal.start)}` : 'Not renewing automatically'}
                  sub={`Next term: ${renewal.months} months to ${dateLabel(renewal.end)} · ${money(renewal.rent)}/month${renewal.rent !== lease.rent ? ` (now ${money(lease.rent)})` : ''}`}
                  end={renewal.custom ? <Pill status="in_progress" label="Your terms" /> : undefined}
                  onClick={() => setSheet('renew')}
                  chevron
                />
              </div>
              {canRenewNow && (
                <button className="btn md tinted mt12" disabled={busy} onClick={() => setSheet('renew')}>
                  <Icon name="renew" /> Renew now
                </button>
              )}
            </Section>
          )}

          {events.length > 0 && (
            <Section title="Autopilot history" action={<Link to="/owner/autopilot">Settings</Link>}>
              <div className="list icons">
                {events.map((e) => (
                  <Row
                    key={e.id}
                    icon={ACTIVITY_KIND[e.kind]?.icon ?? 'sparkle'}
                    iconBg={ACTIVITY_KIND[e.kind]?.color ?? 'var(--accent-fill)'}
                    title={e.title}
                    sub={`${e.text ? `${e.text} · ` : ''}${dateLabel(e.at)}`}
                    chevron={!!e.link && e.link !== `/owner/units/${unit.id}`}
                    to={e.link && e.link !== `/owner/units/${unit.id}` ? e.link : undefined}
                  />
                ))}
              </div>
            </Section>
          )}

          <Section
            title="Documents"
            action={
              <button type="button" className="link" onClick={() => setSheet('doc')}>
                Add
              </button>
            }
            footer={tenant ? `Shared privately with ${firstName(tenant.name)}.` : 'Files you add now are shared with the next tenant.'}
          >
            {documents.length === 0 ? (
              <div className="card">
                <Empty icon="file" title="No documents" text="Add the rent agreement, police verification or a move-in inspection." />
              </div>
            ) : (
              <div className="list icons">
                {documents.map((d) => (
                  <Row key={d.id} icon={d.icon} iconBg={d.color} title={d.title} sub={d.sub} end={<Icon name="download" style={{ width: 20, height: 20, color: 'var(--accent)' }} />} href={d.url} />
                ))}
              </div>
            )}
          </Section>

          <Section footer={tenant ? 'Ending the tenancy keeps past bills and receipts, removes unpaid future bills and creates a fresh invite link.' : undefined}>
            <div className="list">{tenant ? <Row title="End tenancy" danger onClick={() => setSheet('end')} /> : <Row title="Remove this flat" danger onClick={() => setSheet('delete')} />}</div>
          </Section>
        </Col>
      </Columns>

      {tenant && (
        <RecordPaymentSheet open={sheet === 'pay'} onClose={close} unitId={unit.id} units={[{ id: unit.id, label: unit.label, propertyName: property.name, tenantName: tenant.name, outstanding }]} />
      )}
      <MeterSheet open={sheet === 'meter'} onClose={close} unitId={unit.id} rate={lease.electricityRate} months={charges.map((c) => c.month)} readings={meterReadings} />
      {tenant && (
        <RenewSheet open={sheet === 'renew'} onClose={close} unitId={unit.id} renewal={renewal} currentRent={lease.rent} leaseEnd={lease.end} canRenewNow={canRenewNow} tenantName={tenant.name} />
      )}
      <ChargeSheet open={sheet === 'charge'} onClose={close} unitId={unit.id} months={charges.map((c) => c.month)} />
      <DocSheet open={sheet === 'doc'} onClose={close} unitId={unit.id} />

      <Sheet title="End tenancy" open={sheet === 'end'} onClose={close}>
        <Section footer={`${tenant ? firstName(tenant.name) : 'Your tenant'} keeps their past receipts. Anything still unpaid stays on this flat’s ledger.`}>
          <p className="t-body">
            End {tenant?.name}’s tenancy of {unit.label}? {outstanding > 0 ? `${money(outstanding)} is still due.` : 'Nothing is due.'}
          </p>
          <button
            className="btn mt16"
            style={{ background: 'var(--red-fill)' }}
            disabled={busy}
            onClick={async () => {
              const ok = await run(() => endTenancy({ data: { unitId: unit.id } }), { success: 'Tenancy ended. A new invite link is ready.', icon: 'logout' })
              if (ok) close()
            }}
          >
            End tenancy
          </button>
        </Section>
      </Sheet>

      <Sheet title="Remove flat" open={sheet === 'delete'} onClose={close}>
        <Section>
          <p className="t-body">
            Remove {unit.label} from {property.name}? Its documents are removed too. Flats with payment history can’t be removed.
          </p>
          <button
            className="btn mt16"
            style={{ background: 'var(--red-fill)' }}
            disabled={busy}
            onClick={async () => {
              const ok = await run(() => deleteUnit({ data: { unitId: unit.id } }), { success: `${unit.label} removed`, refresh: false })
              if (!ok) return
              await navigate({ to: '/owner/properties' })
              await router.invalidate()
            }}
          >
            Remove flat
          </button>
        </Section>
      </Sheet>
    </Page>
  )
}

function MonthSelect({ id, value, onChange, months }: { id: string; value: string; onChange: (v: string) => void; months: string[] }) {
  return (
    <div className="field">
      <label htmlFor={id}>Bill</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {months.map((m) => (
          <option key={m} value={m}>
            {monthLabel(m)}
          </option>
        ))}
      </select>
    </div>
  )
}

function defaultMonth(months: string[]) {
  const now = monthOf()
  return months.includes(now) ? now : (months.filter((m) => m <= now).at(-1) ?? months[0] ?? now)
}

function MeterSheet({ open, onClose, unitId, rate, months, readings }: { open: boolean; onClose: () => void; unitId: string; rate: number; months: string[]; readings: MeterReading[] }) {
  const { run, busy } = useAction()
  const photoRef = useRef<HTMLInputElement>(null)
  const [month, setMonth] = useState(() => defaultMonth(months))
  const [now, setNow] = useState('')
  const [last, setLast] = useState('')
  const [units, setUnits] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [scan, setScan] = useState<{ state: 'idle' | 'reading' | 'done' | 'error'; text?: string; unclear?: boolean }>({ state: 'idle' })
  const prev = readings.filter((r) => r.month < month && r.reading != null).at(-1)

  // The last reading comes from the previous month's photo or entry, when there is one.
  useEffect(() => {
    if (open) setLast(prev?.reading != null ? String(prev.reading) : '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, month])
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo)), [photo])

  const nowN = toInt(now, -1)
  const lastN = toInt(last, -1)
  const fromMeter = nowN >= 0 && lastN >= 0
  const backwards = fromMeter && nowN < lastN
  const n = fromMeter ? (backwards ? -1 : nowN - lastN) : toInt(units, -1)

  async function readPhoto(file: File) {
    setPhoto(URL.createObjectURL(file))
    setScan({ state: 'reading' })
    const small = await shrinkImage(file)
    const r = await run(() => readMeterPhoto({ data: formData({ file: small, unitId }) }), { refresh: false, onError: (text) => setScan({ state: 'error', text }) })
    if (!r) return
    if (!r.ok) return setScan({ state: 'error', text: r.message })
    setNow(String(r.reading))
    setScan({ state: 'done', text: `Meter shows ${r.reading.toLocaleString('en-IN')} kWh`, unclear: !r.clear })
  }

  function reset() {
    setNow('')
    setUnits('')
    setPhoto(null)
    setScan({ state: 'idle' })
  }

  return (
    <Sheet title="Meter reading" open={open} onClose={onClose}>
      <Section>
        <button type="button" className="meter-scan" onClick={() => photoRef.current?.click()} disabled={scan.state === 'reading'}>
          {photo ? (
            <img src={photo} alt="" />
          ) : (
            <span className="ms-ic">
              <Icon name="camera" />
            </span>
          )}
          <span className="grow">
            <b>{scan.state === 'reading' ? 'Reading the meter…' : scan.state === 'done' ? scan.text : 'Read it from a photo'}</b>
            <span>
              {scan.state === 'reading'
                ? 'This takes a few seconds.'
                : scan.state === 'error'
                  ? scan.text
                  : scan.state === 'done'
                    ? scan.unclear
                      ? 'The photo was a little unclear. Check the digits below.'
                      : 'Check it below, then add it to the bill.'
                    : 'Take a photo of the kWh display. AI reads the number for you.'}
            </span>
          </span>
          {scan.state === 'reading' ? (
            <span className="spinner" aria-hidden="true" />
          ) : (
            <Icon name={scan.state === 'done' ? 'checkCircle' : 'scan'} className={scan.state === 'done' ? 'c-green' : 'c-accent'} />
          )}
        </button>
        <input
          ref={photoRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void readPhoto(f)
          }}
        />
      </Section>
      <Section
        footer={
          backwards
            ? 'The meter can’t be lower than the last reading. Check both numbers.'
            : n > 0
              ? `${money(n * rate)} is added to the ${monthLabel(month)} bill (${n} units at ₹${rate} a unit).`
              : fromMeter || now
                ? `Enter the last reading to work out the units used.`
                : `Enter what the meter shows, or just the units used. Billed at ₹${rate} a unit.`
        }
      >
        <div className="list">
          <MonthSelect id="m-month" value={month} onChange={setMonth} months={months} />
          <Field id="m-now" label="Meter now" value={now} onChange={setNow} inputMode="numeric" placeholder="e.g. 12,480" suffix="kWh" />
          <Field id="m-last" label="Last reading" value={last} onChange={setLast} inputMode="numeric" placeholder={prev ? '' : 'e.g. 12,338'} suffix="kWh" />
          {fromMeter ? (
            <Row title="Units used" value={backwards ? '—' : `${n} units`} />
          ) : (
            <Field id="m-units" label="Units used" value={units} onChange={setUnits} inputMode="numeric" placeholder="e.g. 142" suffix="kWh" />
          )}
        </div>
        <button
          className="btn mt16"
          disabled={busy || n < 0 || !months.length || scan.state === 'reading'}
          onClick={async () => {
            const ok = await run(() => addMeterReading({ data: { unitId, month, units: n, reading: nowN >= 0 ? nowN : undefined } }), { success: 'Electricity added to the bill', icon: 'zap' })
            if (ok) {
              reset()
              onClose()
            }
          }}
        >
          {n > 0 ? `Add ${money(n * rate)} to the bill` : 'Add to bill'}
        </button>
      </Section>
    </Sheet>
  )
}

function RenewSheet({
  open,
  onClose,
  unitId,
  renewal,
  currentRent,
  leaseEnd,
  canRenewNow,
  tenantName,
}: {
  open: boolean
  onClose: () => void
  unitId: string
  renewal: { autoRenew: boolean; autopilotOn: boolean; months: number; rent: number; start: string; end: string }
  currentRent: number
  leaseEnd: string
  canRenewNow: boolean
  tenantName: string
}) {
  const { run, busy } = useAction()
  const [auto, setAuto] = useState(renewal.autoRenew)
  const [months, setMonths] = useState(String(renewal.months))
  const [rent, setRent] = useState(String(renewal.rent))
  useEffect(() => {
    if (!open) return
    setAuto(renewal.autoRenew)
    setMonths(String(renewal.months))
    setRent(String(renewal.rent))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const m = toInt(months)
  const r = toInt(rent)
  const valid = m >= 1 && m <= 60 && r > 0
  const end = valid ? addDays(dueDateFor(addMonths(renewal.start.slice(0, 7), m), Number(renewal.start.slice(8, 10))), -1) : ''
  const pct = valid && currentRent > 0 ? Math.round(((r - currentRent) / currentRent) * 1000) / 10 : 0
  const terms = () => setRenewal({ data: { unitId, autoRenew: auto, months: m, rent: r } })

  return (
    <Sheet title="Lease renewal" open={open} onClose={onClose}>
      <Section
        footer={
          renewal.autopilotOn
            ? `Renews on ${dateLabel(renewal.start)}, a week after autopilot runs. ${firstName(tenantName)} is told 30 days before ${dateLabel(leaseEnd)}.`
            : 'Automatic renewals are off for all your flats. Turn them on from Autopilot, or renew here yourself.'
        }
      >
        <div className="list icons">
          <ToggleRow icon="renew" iconBg="var(--indigo)" title="Renew automatically" sub={renewal.autopilotOn ? undefined : 'Autopilot renewals are off'} checked={auto} onChange={setAuto} />
        </div>
      </Section>
      <Section
        title="Next term"
        footer={
          valid
            ? `${dateLabel(renewal.start)} – ${dateLabel(end)}${r !== currentRent ? ` · ${pct > 0 ? '+' : ''}${pct}% on today’s ${money(currentRent)}` : ' · same rent as now'}`
            : 'Enter 1–60 months and the monthly rent.'
        }
      >
        <div className="chips mb8" role="group" aria-label="Term length">
          {[11, 12, 24, 36].map((x) => (
            <button key={x} type="button" className="chip" aria-pressed={m === x} onClick={() => setMonths(String(x))}>
              {x} months
            </button>
          ))}
        </div>
        <div className="list">
          <Field id="r-months" label="Length" value={months} onChange={setMonths} inputMode="numeric" suffix="months" />
          <Field id="r-rent" label="Monthly rent" value={rent} onChange={setRent} inputMode="numeric" placeholder="₹0" />
        </div>
      </Section>
      <Section>
        <button
          className="btn"
          disabled={busy || !valid}
          onClick={async () => {
            const ok = await run(terms, { success: auto ? 'Renewal terms saved' : 'Automatic renewal turned off for this flat', icon: 'renew' })
            if (ok) onClose()
          }}
        >
          Save renewal terms
        </button>
        {canRenewNow && (
          <button
            className="btn tinted mt8"
            disabled={busy || !valid}
            onClick={async () => {
              const ok = await run(
                async () => {
                  await terms()
                  return renewNow({ data: { unitId } })
                },
                { success: `Renewed until ${valid ? dateLabel(end) : ''}. ${firstName(tenantName)} has been told.`, icon: 'renew' },
              )
              if (ok) onClose()
            }}
          >
            Renew now
          </button>
        )}
      </Section>
    </Sheet>
  )
}

function ChargeSheet({ open, onClose, unitId, months }: { open: boolean; onClose: () => void; unitId: string; months: string[] }) {
  const { run, busy } = useAction()
  const [month, setMonth] = useState(() => defaultMonth(months))
  const [kind, setKind] = useState<'charge' | 'discount'>('charge')
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')
  const n = toInt(amount)
  return (
    <Sheet title={kind === 'charge' ? 'Extra charge' : 'Discount'} open={open} onClose={onClose}>
      <Section>
        <Seg
          value={kind}
          onChange={setKind}
          options={[
            { value: 'charge', label: 'Charge' },
            { value: 'discount', label: 'Discount' },
          ]}
        />
      </Section>
      <Section footer="Your tenant gets a notification and sees it as its own line on the bill.">
        <div className="list">
          <MonthSelect id="c-month" value={month} onChange={setMonth} months={months} />
          <Field id="c-label" label="For" value={label} onChange={setLabel} placeholder={kind === 'charge' ? 'e.g. Water tanker' : 'e.g. Plumber paid by tenant'} maxLength={60} />
          <Field id="c-amount" label="Amount" value={amount} onChange={setAmount} inputMode="numeric" placeholder="₹0" />
        </div>
        <button
          className="btn mt16"
          disabled={busy || n <= 0 || label.trim().length < 2 || !months.length}
          onClick={async () => {
            const ok = await run(() => addChargeLine({ data: { unitId, month, label: label.trim(), amount: kind === 'charge' ? n : -n } }), {
              success: kind === 'charge' ? 'Charge added' : 'Discount added',
              icon: 'receipt',
            })
            if (ok) {
              setLabel('')
              setAmount('')
              onClose()
            }
          }}
        >
          Add {n > 0 ? money(n) : ''} {kind === 'charge' ? 'charge' : 'discount'}
        </button>
      </Section>
    </Sheet>
  )
}

function DocSheet({ open, onClose, unitId }: { open: boolean; onClose: () => void; unitId: string }) {
  const { run, busy } = useAction()
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<'agreement' | 'inspection' | 'verification' | 'other'>('agreement')
  return (
    <Sheet title="Add a document" open={open} onClose={onClose}>
      <Section footer="PDF or photo, up to 8 MB. Stored privately; only you and the tenant can open it.">
        <div className="list">
          <div className="field">
            <label htmlFor="d-kind">Type</label>
            <select id="d-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
              <option value="agreement">Rent agreement</option>
              <option value="inspection">Inspection report</option>
              <option value="verification">Police verification</option>
              <option value="other">Other</option>
            </select>
          </div>
          <Field id="d-title" label="Title" value={title} onChange={setTitle} placeholder={file ? file.name.replace(/\.[^.]+$/, '') : 'e.g. Agreement 2026'} maxLength={80} />
          <Row
            icon="file"
            iconBg="var(--purple-fill)"
            title={file ? file.name : 'Choose a file'}
            sub={file ? `${Math.round(file.size / 1024)} KB` : undefined}
            chevron
            onClick={() => fileRef.current?.click()}
          />
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          hidden
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null)
            e.target.value = ''
          }}
        />
        <button
          className="btn mt16"
          disabled={busy || !file}
          onClick={async () => {
            if (!file) return
            const ok = await run(() => uploadOwnerDocument({ data: formData({ file, unitId, kind, title: title.trim() || undefined }) }), { success: 'Document added', icon: 'file' })
            if (ok) {
              setFile(null)
              setTitle('')
              onClose()
            }
          }}
        >
          {busy ? 'Uploading…' : 'Upload'}
        </button>
      </Section>
    </Sheet>
  )
}
