import { createFileRoute } from '@tanstack/react-router'

import { UnitForm } from '@/components/owner/unit-form'
import { Empty, Page, Section } from '@/components/shell'
import { useI18n } from '@/lib/i18n'
import { useOwner } from '@/lib/owner-store'

export const Route = createFileRoute('/owner/units/new')({
  validateSearch: (s: Record<string, unknown>): { propertyId?: string } => ({ propertyId: typeof s.propertyId === 'string' || typeof s.propertyId === 'number' ? String(s.propertyId) : undefined }),
  component: NewUnit,
})

function NewUnit() {
  const { properties } = useOwner()
  const { t } = useI18n()
  const { propertyId } = Route.useSearch()
  const property = properties.find((p) => p.id === propertyId) ?? (properties.length === 1 ? properties[0] : undefined)

  return (
    <Page title={t('Add a flat')} eyebrow={property?.name} back="/owner/properties" tabs={false}>
      {property ? (
        <UnitForm values={{ propertyId: property.id, label: '', billingStart: '' }} propertyName={property.name} />
      ) : (
        <Section>
          <div className="card">
            <Empty icon="home" title={t('Pick a home first')} text={t('Open Homes and choose which building this flat is in.')} />
          </div>
        </Section>
      )}
    </Page>
  )
}
