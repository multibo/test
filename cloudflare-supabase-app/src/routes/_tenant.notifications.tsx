import { createFileRoute } from '@tanstack/react-router'

import { NoticeList } from '@/components/notice-list'
import { Page, Section } from '@/components/shell'
import { useI18n } from '@/lib/i18n'
import { useTenantStore } from '@/lib/store'

export const Route = createFileRoute('/_tenant/notifications')({
  component: Notifications,
})

function Notifications() {
  const { notices } = useTenantStore()
  const { t } = useI18n()
  return (
    <Page title={t('Notifications')} back="/">
      <Section>
        <NoticeList notices={notices} />
      </Section>
    </Page>
  )
}
