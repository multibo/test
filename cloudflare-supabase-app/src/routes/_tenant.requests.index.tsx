import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import { Empty, Page, Pill, Section, Seg } from '@/components/shell'
import { useI18n } from '@/lib/i18n'
import { CATEGORY_ICON, CATEGORY_LABEL } from '@/lib/smart'
import { useTenantStore } from '@/lib/store'

export const Route = createFileRoute('/_tenant/requests/')({
  component: Requests,
})

function Requests() {
  const { requests } = useTenantStore()
  const [view, setView] = useState<'open' | 'done'>('open')
  const { t, fmt } = useI18n()
  const list = requests.filter((r) => (view === 'open' ? r.status !== 'done' : r.status === 'done'))

  return (
    <Page
      title={t('Requests')}
      eyebrow={t('Repairs and maintenance')}
      right={
        <Link to="/requests/new" className="circle-btn accent" aria-label={t('Report a problem')}>
          <Icon name="plus" />
        </Link>
      }
    >
      <Section>
        <Seg value={view} onChange={setView} options={[{ value: 'open', label: `${t('Open')} · ${requests.filter((r) => r.status !== 'done').length}` }, { value: 'done', label: t('Fixed') }]} />
      </Section>
      <Section>
        {list.length === 0 ? (
          <div className="card">
            <Empty icon="wrench" title={view === 'open' ? t('Nothing needs fixing') : t('No fixed requests yet')} text={t('Report a leak, a broken switch or anything else. Add photos and it reaches your owner and caretaker instantly.')}>
              <Link to="/requests/new" className="btn md auto tinted" style={{ textDecoration: 'none' }}>
                {t('Report a problem')}
              </Link>
            </Empty>
          </div>
        ) : (
          <div className="list">
            {list.map((r) => {
              const c = CATEGORY_ICON[r.category]
              return (
                <Link key={r.id} to="/requests/$requestId" params={{ requestId: r.id }} className="row req-row" style={{ textDecoration: 'none', '--inset': '64px' } as React.CSSProperties}>
                  <span className="icon-sq" style={{ background: c.color, marginTop: 2 }}>
                    <Icon name={c.icon} />
                  </span>
                  <span className="grow">
                    <span className="title" style={{ display: 'block' }}>
                      {r.title}
                    </span>
                    <span className="sub req-meta" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <span>{t(CATEGORY_LABEL[r.category])}</span>
                      <span>{fmt.date(r.createdAt)}</span>
                      {r.photos > 0 && (
                        <span>
                          <Icon name="camera" style={{ width: 14, height: 14 }} /> {r.photos}
                        </span>
                      )}
                    </span>
                    <span style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                      <Pill status={r.status} />
                      {r.status !== 'done' && <Pill status={r.priority} />}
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
      <Section footer={t('Emergencies like a gas smell, sparking or flooding: call your caretaker directly as well.')}>
        <div className="ai-card" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <span className="ai-ic">
            <Icon name="sparkle" />
          </span>
          <span className="t-sub">
            <b>{t('Smart triage.')}</b> {t('Describe the problem in your own words, in English or Hindi. pOS Assist picks the category, flags how urgent it is and suggests a quick fix while you wait.')}
          </span>
        </div>
      </Section>
    </Page>
  )
}
