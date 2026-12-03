import { Link } from '@tanstack/react-router'
import { useEffect } from 'react'

import { Icon } from './icons'
import { Empty } from './shell'
import { useI18n } from '@/lib/i18n'
import { markNoticesRead } from '@/lib/session.functions'
import type { Notice } from '@/lib/types'

/** In-app notifications for tenants and owners. Opening the list marks everything read after a moment. */
export function NoticeList({ notices }: { notices: Notice[] }) {
  const unread = notices.some((n) => n.unread)
  const { t, fmt } = useI18n()
  useEffect(() => {
    if (!unread) return
    const timer = setTimeout(() => void markNoticesRead().catch(() => {}), 1500)
    return () => clearTimeout(timer)
  }, [unread])

  if (!notices.length)
    return (
      <div className="card">
        <Empty icon="bell" title={t('No notifications yet')} text={t('Payments, repairs, bills and reminders show up here.')} />
      </div>
    )

  return (
    <div className="insights">
      {notices.map((n) => {
        const body = (
          <>
            <span className="icon-sq" style={{ background: n.color, width: 36, height: 36, borderRadius: 10 }}>
              <Icon name={n.icon} />
            </span>
            <span style={{ minWidth: 0, flex: 1 }}>
              <span className="between">
                <b className="t-headline" style={{ fontSize: 16 }}>
                  {t(n.title)}
                </b>
                {n.unread && <span className="dot" style={{ background: 'var(--accent)', flex: 'none' }} aria-label={t('New')} />}
              </span>
              <span className="insight-text">{t(n.text)}</span>
              <span className="t-foot c2" style={{ display: 'block', marginTop: 4 }}>
                {fmt.date(n.at, true)} · {fmt.time(n.at)}
              </span>
            </span>
          </>
        )
        const cls = `insight-card notice ${n.unread ? 'unread' : ''}`
        return n.link ? (
          <Link key={n.id} to={n.link as '/'} className={`${cls} notice-link`} style={{ textDecoration: 'none', color: 'inherit' }}>
            {body}
          </Link>
        ) : (
          <div key={n.id} className={cls}>
            {body}
          </div>
        )
      })}
    </div>
  )
}
