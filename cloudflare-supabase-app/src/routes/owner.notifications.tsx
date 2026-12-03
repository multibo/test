import { createFileRoute } from '@tanstack/react-router'

import { NoticeList } from '@/components/notice-list'
import { Page, Section } from '@/components/shell'
import { useI18n } from '@/lib/i18n'
import { useOwner } from '@/lib/owner-store'

export const Route = createFileRoute('/owner/notifications')({
  component: OwnerNotifications,
})

function OwnerNotifications() {
  const { notices } = useOwner()
  const { t } = useI18n()
  return (
    <Page title={t('Notifications')} back="/owner">
      <Section>
        <NoticeList notices={notices} />
      </Section>
    </Page>
  )
}
