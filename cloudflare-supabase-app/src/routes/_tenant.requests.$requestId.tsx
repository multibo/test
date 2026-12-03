import { createFileRoute, notFound } from '@tanstack/react-router'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import { Page, Pill, Row, Section, Sheet } from '@/components/shell'
import { firstName } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { CATEGORY_ICON, CATEGORY_LABEL } from '@/lib/smart'
import { useTenantStore } from '@/lib/store'
import { askOwner, rateRequest, reopenRequest, sendMessage } from '@/lib/tenant.functions'
import { useAction } from '@/lib/use-action'

export const Route = createFileRoute('/_tenant/requests/$requestId')({
  component: RequestDetail,
})

function RequestDetail() {
  const { requestId } = Route.useParams()
  const { requests, tenant } = useTenantStore()
  const { run, busy } = useAction()
  const { t, fmt } = useI18n()
  const [msg, setMsg] = useState('')
  const [reopen, setReopen] = useState(false)
  const [why, setWhy] = useState('')
  const r = requests.find((x) => x.id === requestId)
  if (!r) throw notFound()
  const c = CATEGORY_ICON[r.category]
  const owner = firstName(tenant.owner.name)

  async function send() {
    const text = msg.trim()
    if (!text || busy) return
    setMsg('')
    const ok = await run(() => sendMessage({ data: { requestId: r!.id, text } }))
    if (!ok) setMsg(text)
  }

  async function submitReopen() {
    const ok = await run(() => reopenRequest({ data: { requestId: r!.id, text: why.trim() } }), { success: t('Reopened. {owner} has been told.', { owner }), icon: 'wrench' })
    if (ok) {
      setReopen(false)
      setWhy('')
    }
  }

  return (
    <Page title={t(CATEGORY_LABEL[r.category])} eyebrow={t('Request #{id}', { id: r.id })} back="/requests" tabs={false} className="has-composer">
      <Section>
        <div className="card">
          <div className="hstack" style={{ alignItems: 'flex-start', gap: 12 }}>
            <span className="icon-sq" style={{ background: c.color, width: 40, height: 40, borderRadius: 12 }}>
              <Icon name={c.icon} />
            </span>
            <div className="grow">
              <b className="t-headline">{r.title}</b>
              <div className="t-foot c2" style={{ marginTop: 2 }}>
                {t('Reported {date}', { date: fmt.date(r.createdAt) })}
                {r.photos > 0 && <> · {r.photos === 1 ? t('1 photo') : t('{n} photos', { n: r.photos })}</>}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <Pill status={r.status} />
                <Pill status={r.priority} />
              </div>
            </div>
          </div>
          {r.photoUrls.length > 0 && (
            <div className="photos mt16">
              {r.photoUrls.map((u, i) => (
                <a key={u} href={u} target="_blank" rel="noopener noreferrer" aria-label={t('Open photo {n}', { n: i + 1 })}>
                  <img src={u} alt={t('Photo {n} of the problem', { n: i + 1 })} loading="lazy" />
                </a>
              ))}
            </div>
          )}
          {r.aiSummary && (
            <div className="banner purple mt16" style={{ alignItems: 'flex-start' }}>
              <Icon name="sparkle" />
              <span className="grow">
                <b>pOS Assist</b>
                <span>{t(r.aiSummary)}</span>
              </span>
            </div>
          )}
        </div>
      </Section>

      {r.visit && r.status !== 'done' && (
        <Section>
          <div className="list icons">
            <Row icon="calendar" iconBg="var(--accent-fill)" title={`${fmt.date(r.visit.when, true)}, ${fmt.time(r.visit.when)}`} sub={r.visit.who} end={
                <button className="mini-btn" disabled={busy} onClick={() => run(() => askOwner({ data: { kind: 'reschedule', requestId: r.id } }), { success: t('Asked {owner} for another slot', { owner }), icon: 'calendar' })}>
                  {t('Reschedule')}
                </button>
              }
            />
          </div>
        </Section>
      )}

      <Section title={t('Progress')}>
        <div className="card">
          <ul className="timeline">
            {r.timeline.map((step, i) => (
              <li key={i} className={step.state}>
                <span className="tl-dot" />
                <div className={step.state === 'next' ? 'c2' : 'w6'}>{t(step.label)}</div>
                {step.at && <div className="t-foot c2">{fmt.date(step.at, true)} · {fmt.time(step.at)}</div>}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {r.status === 'done' && (
        <Section title={t('How did it go?')}>
          <div className="card center-text">
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  aria-label={n > 1 ? t('{n} stars', { n }) : t('1 star')}
                  disabled={busy}
                  onClick={() => run(() => rateRequest({ data: { requestId: r.id, rating: n } }), { success: t('Thanks for the feedback'), icon: 'star' })}
                >
                  <Icon name="star" style={{ width: 32, height: 32, color: n <= (r.rating ?? 0) ? 'var(--yellow)' : 'var(--label-3)', fill: n <= (r.rating ?? 0) ? 'var(--yellow)' : 'none' }} />
                </button>
              ))}
            </div>
            <button type="button" className="btn plain mt8" onClick={() => setReopen(true)}>
              {t('Still not fixed? Reopen')}
            </button>
          </div>
        </Section>
      )}

      <Section title={t('Messages')}>
        <div className="thread" style={{ padding: 0 }}>
          {r.messages.map((m, i) => (
            <div key={i} className={`bubble ${m.from === 'me' ? 'me' : m.from === 'ai' ? 'ai' : ''}`}>
              <span className="who">
                {m.name} · {fmt.time(m.at)}
              </span>
              {m.text}
            </div>
          ))}
        </div>
      </Section>

      {tenant.caretaker && (
        <Section>
          <div className="list">
            <Row avatar={tenant.caretaker.name} title={tenant.caretaker.name} sub={t('Caretaker')} href={`tel:${tenant.caretaker.phone}`} end={<Icon name="phone" style={{ width: 20, height: 20, color: 'var(--green-text)' }} />} />
          </div>
        </Section>
      )}

      <div className="composer glass">
        <div className="box">
          <textarea
            rows={1}
            placeholder={t('Message owner and caretaker')}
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
        <button className="circle-btn accent" aria-label={t('Send')} onClick={() => void send()} disabled={!msg.trim() || busy} style={{ opacity: msg.trim() ? 1 : 0.4 }}>
          <Icon name="send" />
        </button>
      </div>

      <Sheet title={t('Reopen request')} open={reopen} onClose={() => setReopen(false)}>
        <Section footer={t('{owner} gets a notification and the request moves back to open.', { owner })}>
          <div className="list">
            <div className="field stack">
              <label htmlFor="reopen-why">{t('What’s still wrong?')}</label>
              <textarea id="reopen-why" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} placeholder={t('e.g. The tap started dripping again after two days')} autoFocus />
            </div>
          </div>
          <button className="btn mt16" disabled={why.trim().length < 3 || busy} onClick={() => void submitReopen()}>
            {t('Reopen request')}
          </button>
        </Section>
      </Sheet>
    </Page>
  )
}
