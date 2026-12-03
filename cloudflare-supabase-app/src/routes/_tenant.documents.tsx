import { createFileRoute } from '@tanstack/react-router'
import { useRef } from 'react'

import { Icon } from '@/components/icons'
import { Empty, Page, Row, Section } from '@/components/shell'
import { useI18n } from '@/lib/i18n'
import { useTenantStore } from '@/lib/store'
import { uploadTenantDocument } from '@/lib/tenant.functions'
import { formData, useAction } from '@/lib/use-action'

export const Route = createFileRoute('/_tenant/documents')({
  component: Documents,
})

function Documents() {
  const { documents, tenant } = useTenantStore()
  const { run, busy } = useAction()
  const fileRef = useRef<HTMLInputElement>(null)
  const { t } = useI18n()

  async function upload(f?: File) {
    if (!f) return
    await run(() => uploadTenantDocument({ data: formData({ file: f, title: f.name.replace(/\.[^.]+$/, '') }) }), { success: t('{name} uploaded', { name: f.name }), icon: 'checkCircle' })
  }

  return (
    <Page title={t('Documents')} back="/more">
      <Section footer={t('Documents are stored privately. Only you and {owner} can open them.', { owner: tenant.owner.name.split(' ')[0] })}>
        {documents.length === 0 ? (
          <div className="card">
            <Empty icon="file" title={t('No documents yet')} text={t('Your rent agreement, ID verification and inspection reports appear here when your owner shares them. You can add your own too.')} />
          </div>
        ) : (
          <div className="list icons">
            {documents.map((d) => (
              <Row key={d.id} icon={d.icon} iconBg={d.color} title={t(d.title)} sub={t(d.sub)} end={<Icon name="download" style={{ width: 20, height: 20, color: 'var(--accent)' }} />} href={d.url} />
            ))}
          </div>
        )}
      </Section>
      <Section footer={t('PDF or photo, up to 8 MB.')}>
        <button className="btn tinted" disabled={busy} onClick={() => fileRef.current?.click()}>
          <Icon name="plus" /> {busy ? t('Uploading…') : t('Upload a document')}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          hidden
          onChange={(e) => {
            void upload(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </Section>
    </Page>
  )
}
