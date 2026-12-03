import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import { Page, Pill, Section, useToast } from '@/components/shell'
import { useI18n } from '@/lib/i18n'
import { CATEGORY_ICON, CATEGORY_LABEL, triageRequest } from '@/lib/smart'
import { useTenantStore } from '@/lib/store'
import { addRequest } from '@/lib/tenant.functions'
import type { Category, Priority } from '@/lib/types'
import { formData, useAction } from '@/lib/use-action'

export const Route = createFileRoute('/_tenant/requests/new')({
  component: NewRequest,
})

const CATS = Object.keys(CATEGORY_LABEL) as Category[]

function NewRequest() {
  const { tenant } = useTenantStore()
  const navigate = useNavigate()
  const toast = useToast()
  const { t } = useI18n()
  const { run, busy } = useAction()
  const [text, setText] = useState('')
  const [category, setCategory] = useState<Category | null>(null)
  const [priority, setPriority] = useState<Priority>('low')
  const [touchedCat, setTouchedCat] = useState(false)
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([])
  const [access, setAccess] = useState<'anytime' | 'call'>('call')
  const fileRef = useRef<HTMLInputElement>(null)
  const triage = text.trim().length > 6 ? triageRequest(text, tenant.owner.name) : null

  useEffect(() => {
    if (!triage) return
    if (!touchedCat) setCategory(triage.category)
    setPriority(triage.priority)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triage?.category, triage?.priority])

  async function submit() {
    if (text.trim().length < 3 || busy) return
    const r = await run(() =>
      addRequest({
        data: formData({
          text: text.trim(),
          category: touchedCat && category ? category : undefined,
          access,
          photos: photos.map((p) => p.file),
        }),
      }),
    )
    if (!r) return
    toast(r.caretakerFirst ? t('Sent to {owner} and {caretaker}', { owner: r.ownerFirst, caretaker: r.caretakerFirst }) : t('Sent to {owner}', { owner: r.ownerFirst }))
    photos.forEach((p) => URL.revokeObjectURL(p.url))
    navigate({ to: '/requests/$requestId', params: { requestId: r.id }, replace: true })
  }

  return (
    <Page title={t('Report a problem')} back="/requests" tabs={false}>
      <Section title={t('What’s wrong?')}>
        <div className="list">
          <div className="field stack">
            <label htmlFor="desc">{t('Describe it in your own words')}</label>
            <textarea id="desc" rows={4} placeholder={t('e.g. Bathroom tap keeps dripping even when closed')} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
          </div>
        </div>
      </Section>

      {triage && (
        <Section>
          <div className="ai-card">
            <div className="hstack">
              <span className="ai-ic" style={{ width: 32, height: 32, borderRadius: 10 }}>
                <Icon name="sparkle" style={{ width: 18, height: 18 }} />
              </span>
              <b className="t-headline" style={{ fontSize: 16 }}>
                pOS Assist
              </b>
              <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                <Pill status={priority} />
              </span>
            </div>
            <p className="t-sub mt8">
              {t('Looks like')} <b>{t(CATEGORY_LABEL[triage.category])}</b>
              {triage.priority === 'high' ? t(', and it sounds urgent. Your caretaker will be alerted right away.') : '.'}
            </p>
            {triage.tip && <p className="t-sub c2 mt8">{t('While you wait:')} {t(triage.tip)}</p>}
          </div>
        </Section>
      )}

      <Section title={t('Category')}>
        <div className="cat-grid">
          {CATS.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => {
                setCategory(c)
                setTouchedCat(true)
              }}
            >
              <span className="icon-sq" style={{ background: CATEGORY_ICON[c].color }}>
                <Icon name={CATEGORY_ICON[c].icon} />
              </span>
              {t(CATEGORY_LABEL[c])}
            </button>
          ))}
        </div>
      </Section>

      <Section title={t('Photos')} footer={t('A clear photo helps the plumber or electrician bring the right part on the first visit.')}>
        <div className="photos">
          {photos.map((ph, i) => (
            <div className="ph-tile thumb" key={ph.url}>
              <img src={ph.url} alt={t('Photo {n}', { n: i + 1 })} />
              <button
                type="button"
                className="thumb-x"
                aria-label={t('Remove photo')}
                onClick={() => {
                  URL.revokeObjectURL(ph.url)
                  setPhotos((p) => p.filter((x) => x.url !== ph.url))
                }}
              >
                <Icon name="x" />
              </button>
            </div>
          ))}
          {photos.length < 6 && (
            <button type="button" className="ph-tile" onClick={() => fileRef.current?.click()} aria-label={t('Add photo')}>
              <Icon name="camera" />
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          multiple
          hidden
          onChange={(e) => {
            const all = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'))
            const files = all.filter((f) => f.size <= 8 * 1024 * 1024).slice(0, 6 - photos.length)
            if (files.length < all.length) toast(t('Some photos were skipped. Each photo must be under 8 MB, up to 6 in total.'), 'alert')
            setPhotos((p) => [...p, ...files.map((file) => ({ file, url: URL.createObjectURL(file) }))])
            e.target.value = ''
          }}
        />
      </Section>

      <Section title={t('Access')}>
        <div className="list">
          {(
            [
              ['call', 'Call me before visiting', 'phone'],
              ['anytime', 'OK to enter with caretaker’s key', 'lock'],
            ] as const
          ).map(([v, label, icon]) => (
            <button key={v} type="button" className="row" onClick={() => setAccess(v)}>
              <span className="icon-sq" style={{ background: 'var(--gray-text)' }}>
                <Icon name={icon} />
              </span>
              <span className="grow title">{t(label)}</span>
              <span className="end">{access === v && <Icon name="check" style={{ width: 20, height: 20, color: 'var(--accent)' }} />}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section>
        <button className="btn" disabled={text.trim().length < 3 || busy} onClick={() => void submit()}>
          <Icon name="send" /> {busy ? (photos.length ? t('Uploading photos…') : t('Sending…')) : t('Send request')}
        </button>
      </Section>
    </Page>
  )
}
