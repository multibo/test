import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { Icon, type IconName } from './icons'
import { useI18n } from '@/lib/i18n'

/* ---------------- Page ---------------- */

export function Page({
  title,
  eyebrow,
  back,
  right,
  tabs = true,
  wide = false,
  className = '',
  children,
}: {
  title: string
  eyebrow?: string
  back?: string
  right?: React.ReactNode
  tabs?: boolean
  /** Use the full width on tablets and desktops (pages laid out with <Columns>). Other pages keep a reading width. */
  wide?: boolean
  className?: string
  children: React.ReactNode
}) {
  const navigate = useNavigate()
  const { t } = useI18n()
  useEffect(() => {
    document.title = `${title} · ${window.location.pathname.startsWith('/owner') ? 'pOS Owner' : 'pOS Tenant'}`
  }, [title])
  return (
    <main id="main-content" tabIndex={-1} className={`page ${back ? 'push' : 'fade'} ${tabs ? '' : 'no-tabs'} ${wide ? 'wide' : ''} ${className}`}>
      <header className="navbar">
        <div className="nav-left" style={{ pointerEvents: 'auto' }}>
          {back && (
            <button
              className="circle-btn glass"
              aria-label={t('Back')}
              onClick={() => (window.history.length > 1 ? window.history.back() : navigate({ to: back }))}
            >
              <Icon name="back" />
            </button>
          )}
        </div>
        <div className="nav-right" style={{ pointerEvents: 'auto', display: 'flex', gap: 8 }}>
          {right}
        </div>
      </header>
      <div className="large-title">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="t-large" style={{ margin: 0 }}>
          {title}
        </h1>
      </div>
      {children}
    </main>
  )
}

export function NavButton({ icon, label, to, onClick, badge }: { icon: IconName; label: string; to?: string; onClick?: () => void; badge?: number }) {
  const inner = (
    <>
      <Icon name={icon} />
      {!!badge && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 2,
            right: 2,
            width: 10,
            height: 10,
            borderRadius: 5,
            background: 'var(--red-fill)',
            boxShadow: '0 0 0 2px var(--bg)',
          }}
        />
      )}
    </>
  )
  if (to)
    return (
      <Link to={to as '/'} className="circle-btn glass" aria-label={label} title={label} style={{ position: 'relative' }}>
        {inner}
      </Link>
    )
  return (
    <button type="button" className="circle-btn glass" aria-label={label} title={label} onClick={onClick} style={{ position: 'relative' }}>
      {inner}
    </button>
  )
}

/* ---------------- Columns ---------------- */

/**
 * Two columns side by side once the content area is wide enough (≥900px, or ≥1100px with the desktop sidebar; media
 * queries in `src/styles.css`, since a container query on `.page` would break its fixed navbar). Only applies on
 * `<Page wide>`. On phones the columns disappear (`display: contents`) and everything stacks in source order.
 */
export function Columns({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`cols ${className}`}>{children}</div>
}
export function Col({ children }: { children: React.ReactNode }) {
  return <div className="col">{children}</div>
}

/* ---------------- Section / rows ---------------- */

export function Section({
  title,
  action,
  footer,
  children,
  style,
  className = '',
}: {
  title?: string
  action?: React.ReactNode
  footer?: React.ReactNode
  children: React.ReactNode
  style?: React.CSSProperties
  className?: string
}) {
  return (
    <section className={`section ${className}`} style={style}>
      {(title || action) && (
        <div className="section-head">
          {title ? <h2>{title}</h2> : <span />}
          {action}
        </div>
      )}
      {children}
      {footer && <div className="section-foot">{footer}</div>}
    </section>
  )
}

export function Row({
  icon,
  iconBg,
  avatar,
  title,
  sub,
  value,
  end,
  chevron,
  to,
  href,
  onClick,
  danger,
  className = '',
}: {
  icon?: IconName | string
  iconBg?: string
  avatar?: string
  title: React.ReactNode
  sub?: React.ReactNode
  value?: React.ReactNode
  end?: React.ReactNode
  chevron?: boolean
  to?: string
  href?: string
  onClick?: () => void
  danger?: boolean
  className?: string
}) {
  const body = (
    <>
      {icon && (
        <span className="icon-sq" style={{ background: iconBg ?? 'var(--accent)' }}>
          <Icon name={icon} />
        </span>
      )}
      {avatar !== undefined && <Avatar name={avatar} />}
      <span className="grow">
        <span className="title" style={{ display: 'block' }}>
          {title}
        </span>
        {sub && (
          <span className="sub" style={{ display: 'block' }}>
            {sub}
          </span>
        )}
      </span>
      {(value !== undefined || end || chevron) && (
        <span className="end">
          {value !== undefined && <span className="value">{value}</span>}
          {end}
          {chevron && <Icon name="chevR" className="chev" />}
        </span>
      )}
    </>
  )
  const cls = `row ${danger ? 'danger' : ''} ${className}`
  if (to)
    return (
      <Link to={to as '/'} className={cls} style={{ textDecoration: 'none' }}>
        {body}
      </Link>
    )
  if (href)
    return (
      <a href={href} className={cls} style={{ textDecoration: 'none' }} target={href.startsWith('http') || href.startsWith('/api/') ? '_blank' : undefined} rel="noopener noreferrer">
        {body}
      </a>
    )
  if (onClick)
    return (
      <button type="button" className={cls} onClick={onClick}>
        {body}
      </button>
    )
  return <div className={cls}>{body}</div>
}

const AVATAR_COLORS = ['#5856d6', '#ff9500', '#34c759', '#ff2d55', '#30b0c7', '#af52de', '#0066d6', '#a2845e']
function avatarColor(name: string) {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}
export function Avatar({ name, size }: { name: string; size?: 'lg' }) {
  const c = avatarColor(name)
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
  return (
    <span
      className={`avatar ${size ?? ''}`}
      aria-hidden="true"
      style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${c} 80%, white), ${c})` }}
    >
      {initials}
    </span>
  )
}

const STATUS: Record<string, { label: string; cls: string; icon?: IconName }> = {
  paid: { label: 'Paid', cls: 'green', icon: 'check' },
  due: { label: 'Due', cls: 'orange', icon: 'calendar' },
  upcoming: { label: 'Upcoming', cls: 'gray' },
  partial: { label: 'Partly paid', cls: 'orange', icon: 'rupee' },
  overdue: { label: 'Overdue', cls: 'red', icon: 'alert' },
  open: { label: 'Open', cls: 'orange' },
  in_progress: { label: 'In progress', cls: 'blue' },
  done: { label: 'Done', cls: 'green', icon: 'check' },
  pending: { label: 'Awaiting owner', cls: 'purple', icon: 'clock' },
  confirmed: { label: 'Confirmed', cls: 'green', icon: 'check' },
  rejected: { label: 'Rejected', cls: 'red' },
  high: { label: 'Urgent', cls: 'red' },
  medium: { label: 'Medium', cls: 'orange' },
  low: { label: 'Low', cls: 'green' },
}

export function Pill({ status, label }: { status: string; label?: string }) {
  const { t } = useI18n()
  const s = STATUS[status] ?? { label: status, cls: 'gray' }
  return (
    <span className={`pill ${s.cls}`}>
      {s.icon && <Icon name={s.icon} style={{ width: 14, height: 14 }} />}
      {label ?? t(s.label)}
    </span>
  )
}

export function Empty({ icon, title, text, children }: { icon: IconName; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <span className="em-ic">
        <Icon name={icon} />
      </span>
      <b className="t-headline">{title}</b>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}

/* ---------------- Segmented control ---------------- */

export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  const i = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div className="seg" role="group" style={{ '--n': options.length, '--i': i } as React.CSSProperties}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---------------- Tab bar ---------------- */

export interface Tab {
  to: string
  label: string
  icon: IconName
  /** Only active on an exact match (for the home tab). */
  end?: boolean
  badge?: number
}

/**
 * Glass tab bar on phones and tablets; on desktops (≥1024px) the same element becomes a sidebar with the app name.
 * Full-screen flows (forms, threads with a composer) listed in `hiddenOn` hide it on phones and tablets only.
 */
export function TabBar({ tabs, hiddenOn = [], app }: { tabs: Tab[]; hiddenOn?: RegExp[]; app: 'Tenant' | 'Owner' }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { t: tr } = useI18n()
  const hidden = hiddenOn.some((re) => re.test(pathname))
  const i = tabs.findIndex((t) => (t.end ? pathname === t.to || pathname === `${t.to}/` : pathname === t.to || pathname.startsWith(`${t.to}/`)))
  return (
    <nav className={`tabbar glass ${hidden ? 'tabbar-flow' : ''}`} aria-label={tr('Main')} style={{ '--n': tabs.length, '--i': Math.max(0, i) } as React.CSSProperties}>
      <Link to={tabs[0].to as '/'} className="tab-brand" aria-label={`pOS ${app}`}>
        <img src="/icons/icon.svg" alt="" width={36} height={36} />
        <span>
          <b>pOS</b>
          <small>{tr(app)}</small>
        </span>
      </Link>
      <span className={`tab-lens ${i < 0 ? 'off' : ''}`} aria-hidden="true" />
      {tabs.map((t, idx) => (
        <Link key={t.to} to={t.to as '/'} className="tab" aria-current={idx === i ? 'page' : undefined} style={{ textDecoration: 'none' }}>
          <Icon name={t.icon} />
          <span>{tr(t.label)}</span>
          {!!t.badge && (
            <span className="badge" aria-hidden="true">
              {t.badge}
            </span>
          )}
        </Link>
      ))}
    </nav>
  )
}

/* ---------------- Sheet ---------------- */

export function Sheet({
  title,
  open,
  onClose,
  children,
}: {
  title: string
  open: boolean
  onClose: () => void
  children: React.ReactNode
}) {
  const [closing, setClosing] = useState(false)
  const { t } = useI18n()
  const close = useCallback(() => {
    setClosing(true)
    setTimeout(() => {
      setClosing(false)
      onClose()
    }, 220)
  }, [onClose])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])
  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div className={`sheet-root ${closing ? 'closing' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="scrim" onClick={close} />
      <div className={`sheet ${closing ? 'closing' : ''}`} tabIndex={-1}>
        <div className="sheet-head">
          <button className="circle-btn plain" aria-label={t('Close')} onClick={close}>
            <Icon name="x" />
          </button>
          <h3>{title}</h3>
          <span />
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

/* ---------------- Toast ---------------- */

type ToastFn = (text: string, icon?: IconName) => void
const ToastCtx = createContext<ToastFn>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState<{ id: number; text: string; icon: IconName; out?: boolean } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  // Toasts often carry server messages, so translate at display time (already-Hindi text passes through unchanged).
  const { t: tr } = useI18n()
  const show = useCallback<ToastFn>((text, icon = 'checkCircle') => {
    clearTimeout(timer.current)
    const id = Date.now()
    setT({ id, text, icon })
    timer.current = setTimeout(() => {
      setT((c) => (c && c.id === id ? { ...c, out: true } : c))
      setTimeout(() => setT((c) => (c && c.id === id ? null : c)), 260)
    }, icon === 'alert' ? 5000 : 2600)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {t && (
        <div className="toast-wrap" role="status" aria-live="polite">
          <div className={`toast ${t.out ? 'out' : ''}`}>
            <Icon name={t.icon} />
            <span>{tr(t.text)}</span>
          </div>
        </div>
      )}
    </ToastCtx.Provider>
  )
}

/** An on/off setting row (pOS switch). */
export function ToggleRow({ icon, iconBg, title, sub, checked, onChange, disabled }: { icon: IconName | string; iconBg: string; title: string; sub?: string; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`row toggle-row ${checked ? 'is-on' : ''}`}>
      <span className="icon-sq" style={{ background: iconBg }}>
        <Icon name={icon} />
      </span>
      <span className="grow">
        <span className="title" style={{ display: 'block' }}>
          {title}
        </span>
        {sub && (
          <span className="sub" style={{ display: 'block' }}>
            {sub}
          </span>
        )}
      </span>
      <span className="switch">
        <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span />
      </span>
    </label>
  )
}
