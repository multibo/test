import { Pill } from '@/components/shell'
import { useI18n } from '@/lib/i18n'
import type { OwnerData } from '@/lib/owner.functions'

export type OwnerUnit = OwnerData['properties'][number]['units'][number]

/** One status per flat, in order of what needs the owner's attention first. */
export function unitState(u: OwnerUnit): { status: string; label: string } {
  if (!u.tenant) return { status: 'upcoming', label: 'Vacant' }
  if (u.awaiting > 0) return { status: 'pending', label: 'Confirm payment' }
  if (u.overdue) return { status: 'overdue', label: 'Overdue' }
  if (u.outstanding > 0) return { status: 'due', label: 'Due' }
  return { status: 'paid', label: 'Paid' }
}

export function UnitPill({ unit }: { unit: OwnerUnit }) {
  const { t } = useI18n()
  const s = unitState(unit)
  return <Pill status={s.status} label={t(s.label)} />
}
