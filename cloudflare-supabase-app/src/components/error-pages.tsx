import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'

import { Icon } from './icons'
import { useI18n } from '@/lib/i18n'

export function NotFoundPage() {
  const { t } = useI18n()
  return (
    <main className="page fade">
      <div className="empty" style={{ minHeight: '70dvh', justifyContent: 'center' }}>
        <span className="em-ic">
          <Icon name="home" />
        </span>
        <b className="t-title2">{t('Page not found')}</b>
        <p>{t('This page doesn’t exist. Check the address or go back home.')}</p>
        <Link to="/" className="btn md auto" style={{ textDecoration: 'none' }}>
          {t('Go home')}
        </Link>
      </div>
    </main>
  )
}

export function RouteErrorPage({ reset }: ErrorComponentProps) {
  const router = useRouter()
  const { t } = useI18n()
  return (
    <main className="page fade">
      <div className="empty" style={{ minHeight: '70dvh', justifyContent: 'center' }}>
        <span className="em-ic">
          <Icon name="alert" />
        </span>
        <b className="t-title2">{t('This page couldn’t load')}</b>
        <p role="alert">{t('Please try again, or go back home.')}</p>
        <div className="btn-row">
          <button
            type="button"
            className="btn md"
            onClick={() => {
              reset()
              void router.invalidate()
            }}
          >
            {t('Try again')}
          </button>
          <Link to="/" className="btn md gray" style={{ textDecoration: 'none' }}>
            {t('Go home')}
          </Link>
        </div>
      </div>
    </main>
  )
}
