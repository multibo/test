import { createFileRoute, notFound } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import { Page, Pill, Row, Section, Sheet } from '@/components/shell'
import { dateLabel, firstName, timeLabel } from '@/lib/format'
import { updateRequest } from '@/lib/owner.functions'
import { useOwner } from '@/lib/owner-store'
import { CATEGORY_ICON, CATEGORY_LABEL } from '@/lib/smart'
import { useAction } from '@/lib/use-action'

export const Route = createFileRoute('/owner/requests/$requestId')({
  component: OwnerRequest,
})

/** A datetime-local value for tomorrow at 10:00 in the browser's time zone. */
function tomorrowAt10() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(10, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T10:00`
}

function OwnerRequest() {
  const { requestId } = Route.useParams()
  const { requests, properties, owner } = useOwner()
  const { run, busy } = useAction()
  const [msg, setMsg] = useState('')
  const [asStaff, setAsStaff] = useState(false)
  const [visit, setVisit] = useState(false)
  const [when, setWhen] = useState('')
  const [who, setWho] = useState('')
  const marked = useRef(false)
  const r = requests.find((x) => x.id === requestId)
  const property = properties.find((p) => p.units.some((u) => u.id === r?.unitId))
  const unit = property?.units.find((u) => u.id === r?.unitId)
  const seen = !!r?.timeline.some((s) => /^Seen by/.test(s.label))

  // Opening a new request tells the tenant you've seen it.
  useEffect(() => {
    if (!r || seen || r.status === 'done' || marked.current) return
    marked.current = true
    void updateRequest({ data: { action: 'seen', requestId: r.id } }).catch(() => {})
  }, [r, seen])

  if (!r) throw notFound()
  const c = CATEGORY_ICON[r.category]
  const tenant = firstName(r.tenantName || 'Tenant')
  const caretaker = property?.caretakerName

  async function send() {
    const text = msg.trim()
    if (!text || busy) return
    setMsg('')
    const ok = await run(() => updateRequest({ data: { action: 'message', requestId: r!.id, text, asStaff } }))
    if (!ok) setMsg(text)
  }

  function openVisit() {
    setWhen(tomorrowAt10())
    setWho(r?.visit?.who || caretaker || '')
    setVisit(true)
  }

  async function bookVisit() {
    const at = new Date(when)
    if (Number.isNaN(at.getTime()) || who.trim().length < 2) return
    const ok = await run(() => updateRequest({ data: { action: 'visit', requestId: r!.id, when: at.toISOString(), who: who.trim() } }), { success: `Visit booked. ${tenant} has been told.`, icon: 'calendar' })
    if (ok) setVisit(false)
  }

  return (
    <Page title={CATEGORY_LABEL[r.category]} eyebrow={`Request #${r.id} · ${r.unitLabel}`} back="/owner/requests" tabs={false} className="has-composer">
      <Section>
        <div className="card">
          <div className="hstack" style={{ alignItems: 'flex-start', gap: 12 }}>
            <span className="icon-sq" style={{ background: c.color, width: 40, height: 40, borderRadius: 12 }}>
              <Icon name={c.icon} />
            </span>
            <div className="grow">
              <b className="t-headline">{r.title}</b>
              <div className="t-foot c2" style={{ marginTop: 2 }}>
                {r.tenantName || 'Tenant'} · {dateLabel(r.createdAt)}
                {r.photos > 0 && ` · ${r.photos} photo${r.photos === 1 ? '' : 's'}`}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <Pill status={r.status} />
                <Pill status={r.priority} />
              </div>
            </div>
          </div>
          {r.details && r.details !== r.title && <p className="t-body mt12">{r.details}</p>}
          {r.photoUrls.length > 0 && (
            <div className="photos mt16">
              {r.photoUrls.map((u, i) => (
                <a key={u} href={u} target="_blank" rel="noopener noreferrer" aria-label={`Open photo ${i + 1}`}>
                  <img src={u} alt={`Photo ${i + 1} of the problem`} loading="lazy" />
                </a>
              ))}
            </div>
          )}
          {r.aiSummary && (
            <div className="banner purple mt16" style={{ alignItems: 'flex-start' }}>
              <Icon name="sparkle" />
              <span className="grow">
                <b>pOS Assist triage</b>
                <span>{r.aiSummary}</span>
              </span>
            </div>
          )}
        </div>
      </Section>

      {r.status !== 'done' && (
        <Section>
          <div className="btn-row">
            <button className="btn md tinted" disabled={busy} onClick={openVisit}>
              <Icon name="calendar" /> {r.visit ? 'Change visit' : 'Book a visit'}
            </button>
            <button className="btn md" disabled={busy} onClick={() => void run(() => updateRequest({ data: { action: 'done', requestId: r.id } }), { success: `Marked fixed. ${tenant} can rate it.` })}>
              <Icon name="check" /> Mark fixed
            </button>
          </div>
        </Section>
      )}

      {r.visit && r.status !== 'done' && (
        <Section>
          <div className="list icons">
            <Row icon="calendar" iconBg="var(--accent-fill)" title={`${dateLabel(r.visit.when, true)}, ${timeLabel(r.visit.when)}`} sub={r.visit.who} />
          </div>
        </Section>
      )}

      {r.status === 'done' && (
        <Section>
          <div className="card center-text">
            {r.rating ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }} aria-label={`${r.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Icon key={n} name="star" style={{ width: 26, height: 26, color: n <= r.rating! ? 'var(--yellow)' : 'var(--label-3)', fill: n <= r.rating! ? 'var(--yellow)' : 'none' }} />
                  ))}
                </div>
                <p className="t-sub c2 mt8">{tenant} rated this repair.</p>
              </>
            ) : (
              <p className="t-sub c2">Fixed. {tenant} can rate the repair or reopen it if it’s still not right.</p>
            )}
          </div>
        </Section>
      )}

      <Section title="Progress">
        <div className="card">
          <ul className="timeline">
            {r.timeline.map((t, i) => (
              <li key={i} className={t.state}>
                <span className="tl-dot" />
                <div className={t.state === 'next' ? 'c2' : 'w6'}>{t.label}</div>
                {t.at && (
                  <div className="t-foot c2">
                    {dateLabel(t.at, true)} · {timeLabel(t.at)}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section title="Messages">
        {r.messages.length === 0 ? (
          <p className="t-sub c2">No messages yet. Ask {tenant} for a good time to visit, or share an update.</p>
        ) : (
          <div className="thread" style={{ padding: 0 }}>
            {r.messages.map((m, i) => (
              // On the owner side, your and your caretaker's messages are on the right.
              <div key={i} className={`bubble ${m.from === 'owner' || m.from === 'staff' ? 'me' : m.from === 'ai' ? 'ai' : ''}`}>
                <span className="who">
                  {m.name} · {timeLabel(m.at)}
                </span>
                {m.text}
              </div>
            ))}
          </div>
        )}
      </Section>

      {unit?.tenant && (
        <Section>
          <div className="list">
            <Row avatar={unit.tenant.name} title={unit.tenant.name} sub={`Tenant · ${unit.label}`} href={`tel:${unit.tenant.phone}`} end={<Icon name="phone" style={{ width: 20, height: 20, color: 'var(--green-text)' }} />} />
          </div>
        </Section>
      )}

      <div className="composer glass">
        {caretaker && (
          <button type="button" className={`mini-btn ${asStaff ? '' : 'plain'}`} aria-pressed={asStaff} onClick={() => setAsStaff((v) => !v)} title="Choose who the message is from" style={{ flex: 'none' }}>
            {asStaff ? firstName(caretaker) : firstName(owner.name)}
          </button>
        )}
        <div className="box">
          <textarea
            rows={1}
            placeholder={`Message ${tenant}`}
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void send()
              }
            }}
          />
        </div>
        <button className="circle-btn accent" aria-label="Send" onClick={() => void send()} disabled={!msg.trim() || busy} style={{ opacity: msg.trim() ? 1 : 0.4 }}>
          <Icon name="send" />
        </button>
      </div>

      <Sheet title={r.visit ? 'Change visit' : 'Book a visit'} open={visit} onClose={() => setVisit(false)}>
        <Section footer={`${tenant} gets a notification with the time and who is coming.`}>
          <div className="list">
            <div className="field">
              <label htmlFor="visit-when">When</label>
              <input id="visit-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="visit-who">Who’s coming</label>
              <input id="visit-who" value={who} onChange={(e) => setWho(e.target.value)} placeholder="e.g. Ramesh (plumber)" maxLength={80} />
            </div>
          </div>
          <button className="btn mt16" disabled={busy || !when || who.trim().length < 2} onClick={() => void bookVisit()}>
            Book visit
          </button>
        </Section>
      </Sheet>
    </Page>
  )
}
