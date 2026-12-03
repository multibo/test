import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import { Empty, Page, Pill, Section, Seg } from '@/components/shell'
import { useI18n } from '@/lib/i18n'
import { useOwner } from '@/lib/owner-store'
import { CATEGORY_ICON, CATEGORY_LABEL } from '@/lib/smart'

export const Route = createFileRoute('/owner/requests/')({
  component: OwnerRequests,
})

const PRIORITY = { high: 0, medium: 1, low: 2 } as const

function OwnerRequests() {
  const { requests } = useOwner()
  const { t, fmt } = useI18n()
  const [view, setView] = useState<'open' | 'done'>('open')
  const openCount = requests.filter((r) => r.status !== 'done').length
  const list = requests
    .filter((r) => (view === 'open' ? r.status !== 'done' : r.status === 'done'))
    .sort((a, b) => (view === 'open' ? PRIORITY[a.priority] - PRIORITY[b.priority] || b.createdAt.localeCompare(a.createdAt) : b.updatedAt.localeCompare(a.updatedAt)))

  return (
    <Page title={t('Repairs')} eyebrow={t('Requests from your tenants')}>
      <Section>
        <Seg value={view} onChange={setView} options={[{ value: 'open', label: `${t('Open')} · ${openCount}` }, { value: 'done', label: t('Fixed') }]} />
      </Section>
      <Section>
        {list.length === 0 ? (
          <div className="card">
            <Empty
              icon="wrench"
              title={view === 'open' ? t('No open repairs') : t('Nothing fixed yet')}
              text={t('When a tenant reports a problem, it arrives here with photos, a category and how urgent it is.')}
            />
          </div>
        ) : (
          <div className="list">
            {list.map((r) => {
              const c = CATEGORY_ICON[r.category]
              const seen = r.timeline.some((s) => /^Seen by/.test(s.label))
              return (
                <Link key={r.id} to="/owner/requests/$requestId" params={{ requestId: r.id }} className="row req-row" style={{ textDecoration: 'none', '--inset': '64px' } as React.CSSProperties}>
                  <span className="icon-sq" style={{ background: c.color, marginTop: 2 }}>
                    <Icon name={c.icon} />
                  </span>
                  <span className="grow">
                    <span className="title" style={{ display: 'block' }}>
                      {!seen && r.status === 'open' && <span className="dot" style={{ background: 'var(--accent)', display: 'inline-block', marginRight: 6, verticalAlign: 'middle' }} aria-label={t('New')} />}
                      {r.title}
                    </span>
                    <span className="sub req-meta" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <span>{r.unitLabel}</span>
                      {r.tenantName && <span>{r.tenantName}</span>}
                      <span>{t(CATEGORY_LABEL[r.category])}</span>
                      <span>{fmt.date(r.createdAt)}</span>
                      {r.photos > 0 && (
                        <span>
                          <Icon name="camera" style={{ width: 14, height: 14, display: 'inline' }} /> {r.photos}
                        </span>
                      )}
                    </span>
                    <span style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                      <Pill status={r.status} />
                      {r.status !== 'done' && <Pill status={r.priority} />}
                      {r.rating && <Pill status="done" label={`${r.rating}★`} />}
                    </span>
                  </span>
                  <span className="end">
                    <Icon name="chevR" className="chev" />
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </Section>
    </Page>
  )
}
