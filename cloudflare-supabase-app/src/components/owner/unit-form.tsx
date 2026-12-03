/** Add / edit a flat with its lease terms. Used by /owner/units/new and /owner/units/$unitId/edit. */
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { Field, toInt } from './field'
import { Icon } from '@/components/icons'
import { Section } from '@/components/shell'
import { addDays, addMonths, monthOf, today } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { saveUnit } from '@/lib/owner.functions'
import type { Lease } from '@/lib/types'
import { useAction } from '@/lib/use-action'

export interface UnitFormValues {
  id?: string
  propertyId: string
  label: string
  billingStart: string
  lease?: Lease
}

type Form = Record<
  'label' | 'leaseStart' | 'leaseEnd' | 'billingStart' | 'rent' | 'maintenance' | 'deposit' | 'depositHeld' | 'dueDay' | 'lateFeePerDay' | 'graceDays' | 'escalationPct' | 'nextEscalation' | 'noticeMonths' | 'lockInEnd' | 'advanceMonthsAllowed' | 'electricityRate',
  string
>

function initial(v: UnitFormValues): Form {
  const l = v.lease
  const start = l?.start ?? today()
  return {
    label: v.label,
    leaseStart: start,
    // Most Indian rental agreements run 11 months.
    leaseEnd: l?.end ?? addDays(`${addMonths(start.slice(0, 7), 11)}${start.slice(7)}`, -1),
    billingStart: v.billingStart || monthOf(start),
    rent: l ? String(l.rent) : '',
    maintenance: l ? String(l.maintenance) : '0',
    deposit: l ? String(l.deposit) : '',
    depositHeld: l ? String(l.depositHeld) : '',
    dueDay: String(l?.dueDay ?? 5),
    lateFeePerDay: String(l?.lateFeePerDay ?? 0),
    graceDays: String(l?.graceDays ?? 3),
    escalationPct: String(l?.escalationPct ?? 5),
    nextEscalation: l?.nextEscalation ?? '',
    noticeMonths: String(l?.noticeMonths ?? 2),
    lockInEnd: l?.lockInEnd ?? '',
    advanceMonthsAllowed: String(l?.advanceMonthsAllowed ?? 3),
    electricityRate: String(l?.electricityRate ?? 8),
  }
}

export function UnitForm({ values, propertyName }: { values: UnitFormValues; propertyName: string }) {
  const navigate = useNavigate()
  const { run, busy } = useAction()
  const { t } = useI18n()
  const [f, setF] = useState<Form>(() => initial(values))
  const [error, setError] = useState('')
  const [touched, setTouched] = useState<Set<keyof Form>>(() => new Set(values.lease ? (['leaseEnd', 'billingStart', 'lockInEnd'] as const) : []))
  const set = (k: keyof Form) => (v: string) => {
    setTouched((s) => new Set(s).add(k))
    setF((s) => ({ ...s, [k]: v }))
  }
  // Smart fill: a new start date moves the end (11 months), the first bill and an empty lock-in along with it.
  const setStart = (v: string) =>
    setF((s) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return { ...s, leaseStart: v }
      return {
        ...s,
        leaseStart: v,
        leaseEnd: touched.has('leaseEnd') ? s.leaseEnd : addDays(`${addMonths(v.slice(0, 7), 11)}${v.slice(7)}`, -1),
        billingStart: touched.has('billingStart') ? s.billingStart : monthOf(v),
      }
    })
  const rentNum = toInt(f.rent)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (f.label.trim().length < 1) return setError(t('Name the flat, e.g. Flat 304.'))
    if (toInt(f.rent) <= 0) return setError(t('Enter the monthly rent.'))
    const deposit = toInt(f.deposit)
    const res = await run(
      () =>
        saveUnit({
          data: {
            id: values.id,
            propertyId: values.propertyId,
            label: f.label.trim(),
            leaseStart: f.leaseStart,
            leaseEnd: f.leaseEnd,
            billingStart: f.billingStart,
            rent: toInt(f.rent),
            maintenance: toInt(f.maintenance),
            deposit,
            depositHeld: f.depositHeld.trim() === '' ? deposit : toInt(f.depositHeld),
            dueDay: Math.min(28, Math.max(1, toInt(f.dueDay, 5))),
            lateFeePerDay: toInt(f.lateFeePerDay),
            graceDays: toInt(f.graceDays, 3),
            escalationPct: toInt(f.escalationPct, 5),
            nextEscalation: f.nextEscalation,
            noticeMonths: toInt(f.noticeMonths, 2),
            lockInEnd: f.lockInEnd,
            advanceMonthsAllowed: toInt(f.advanceMonthsAllowed, 3),
            electricityRate: toInt(f.electricityRate, 8),
          },
        }),
      { success: values.id ? t('Lease saved. Your tenant has been told.') : t('Flat added'), icon: 'home', onError: setError },
    )
    if (res) void navigate({ to: '/owner/units/$unitId', params: { unitId: res.id }, replace: true })
  }

  return (
    <form onSubmit={submit} noValidate>
      <Section title={propertyName}>
        <div className="list">
          <Field id="u-label" label={t('Flat')} value={f.label} onChange={set('label')} placeholder={t('e.g. Flat 304')} maxLength={60} required />
          <Field id="u-rent" label={t('Rent')} value={f.rent} onChange={set('rent')} inputMode="numeric" placeholder={t('₹ a month')} suffix={t('/mo')} />
          <Field id="u-maint" label={t('Maintenance')} value={f.maintenance} onChange={set('maintenance')} inputMode="numeric" placeholder="₹0" suffix={t('/mo')} />
          <Field id="u-due" label={t('Due on day')} value={f.dueDay} onChange={set('dueDay')} inputMode="numeric" placeholder="5" suffix={t('of month')} />
        </div>
      </Section>

      <Section title={t('Lease')} footer={t('Bills are created every month from the first billing month until the lease ends.')}>
        <div className="list">
          <Field id="u-start" label={t('Starts')} type="date" value={f.leaseStart} onChange={setStart} />
          <Field id="u-end" label={t('Ends')} type="date" value={f.leaseEnd} onChange={set('leaseEnd')} />
          <Field id="u-bill" label={t('First bill')} type="month" value={f.billingStart} onChange={set('billingStart')} />
          <Field id="u-lock" label={t('Lock-in until')} type="date" value={f.lockInEnd} onChange={set('lockInEnd')} />
          <Field id="u-notice" label={t('Notice')} value={f.noticeMonths} onChange={set('noticeMonths')} inputMode="numeric" suffix={t('months')} />
        </div>
      </Section>

      <Section title={t('Deposit')}>
        <div className="list">
          <Field id="u-dep" label={t('Agreed')} value={f.deposit} onChange={set('deposit')} inputMode="numeric" placeholder={rentNum > 0 ? t('e.g. {amount} (2 months)', { amount: `₹${(rentNum * 2).toLocaleString('en-IN')}` }) : '₹0'} />
          <Field id="u-held" label={t('You hold')} value={f.depositHeld} onChange={set('depositHeld')} inputMode="numeric" placeholder={t('Same as agreed')} />
        </div>
      </Section>

      <Section title={t('Rules')} footer={t('The annual increase applies from the next increase date (a year after the lease starts if left blank). With autopilot on, late fees are added to overdue bills for you.')}>
        <div className="list">
          <Field id="u-late" label={t('Late fee')} value={f.lateFeePerDay} onChange={set('lateFeePerDay')} inputMode="numeric" placeholder={rentNum > 0 ? `₹${Math.max(50, Math.round(rentNum / 300 / 10) * 10)}` : '₹0'} suffix={t('/day')} />
          <Field id="u-grace" label={t('Grace period')} value={f.graceDays} onChange={set('graceDays')} inputMode="numeric" suffix={t('days')} />
          <Field id="u-esc" label={t('Annual increase')} value={f.escalationPct} onChange={set('escalationPct')} inputMode="numeric" suffix="%" />
          <Field id="u-next" label={t('Next increase')} type="date" value={f.nextEscalation} onChange={set('nextEscalation')} />
          <Field id="u-adv" label={t('Pay ahead up to')} value={f.advanceMonthsAllowed} onChange={set('advanceMonthsAllowed')} inputMode="numeric" suffix={t('months')} />
          <Field id="u-elec" label={t('Electricity')} value={f.electricityRate} onChange={set('electricityRate')} inputMode="numeric" suffix={t('₹/unit')} />
        </div>
      </Section>

      <Section>
        {error && (
          <div className="banner mb16" role="alert">
            <Icon name="alert" />
            <span className="grow">{error}</span>
          </div>
        )}
        <button className="btn" type="submit" disabled={busy}>
          {busy ? t('Saving…') : values.id ? t('Save lease') : t('Add flat')}
        </button>
      </Section>
    </form>
  )
}
