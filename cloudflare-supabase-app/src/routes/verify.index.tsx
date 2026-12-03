import { createFileRoute } from '@tanstack/react-router'

import { Icon } from '@/components/icons'
import { Page, Section } from '@/components/shell'
import { VerifyForm } from '@/components/verify-form'
import { useI18n } from '@/lib/i18n'

export const Route = createFileRoute('/verify/')({
  head: () => ({ meta: [{ title: 'Verify a rent receipt · pOS' }, { name: 'robots', content: 'noindex' }] }),
  component: VerifyIndex,
})

function VerifyIndex() {
  const { t } = useI18n()
  return (
    <Page title={t('Verify a receipt')} eyebrow={t('pOS rent receipts')} tabs={false}>
      <Section footer={t('Every confirmed pOS receipt carries a code. Employers, banks and visa offices can check it here without an account.')}>
        <div className="card verify-intro">
          <span className="icon-sq" style={{ background: 'var(--green-fill)' }}>
            <Icon name="shield" />
          </span>
          <p className="t-sub">{t('Type the verification code printed on the receipt to see the payment the owner confirmed.')}</p>
        </div>
      </Section>
      <Section>
        <VerifyForm autoFocus />
      </Section>
    </Page>
  )
}
