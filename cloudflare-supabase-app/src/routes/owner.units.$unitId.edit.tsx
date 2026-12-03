import { createFileRoute } from '@tanstack/react-router'

import { UnitForm } from '@/components/owner/unit-form'
import { Page } from '@/components/shell'
import { useI18n } from '@/lib/i18n'
import { getOwnerUnit } from '@/lib/owner.functions'

export const Route = createFileRoute('/owner/units/$unitId/edit')({
  loader: ({ params }) => getOwnerUnit({ data: { unitId: params.unitId } }),
  component: EditUnit,
})

function EditUnit() {
  const { unit, property, lease } = Route.useLoaderData()
  const { t } = useI18n()
  return (
    <Page title={t('Edit lease')} eyebrow={`${unit.label} · ${property.name}`} back={`/owner/units/${unit.id}`} tabs={false}>
      <UnitForm values={{ id: unit.id, propertyId: property.id, label: unit.label, billingStart: unit.billingStart, lease }} propertyName={property.name} />
    </Page>
  )
}
