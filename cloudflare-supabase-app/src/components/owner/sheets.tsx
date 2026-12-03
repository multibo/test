/** Sheets the owner opens from several screens (dashboard, payments, a flat). */
import { useEffect, useState } from 'react'

import { Field, toInt } from './field'
import { Section, Seg, Sheet } from '@/components/shell'
import { money, today } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { recordPayment, type OwnerData } from '@/lib/owner.functions'
import { useAction } from '@/lib/use-action'

export interface PayableUnit {
  id: string
  label: string
  propertyName: string
  tenantName: string
  outstanding: number
}

/** Cash, cheque/bank or UPI received outside the app: the bill is settled and the tenant gets a receipt. */
export function RecordPaymentSheet({ open, onClose, units, unitId }: { open: boolean; onClose: () => void; units: PayableUnit[]; unitId?: string }) {
  const { run, busy } = useAction()
  const { t } = useI18n()
  const [uid, setUid] = useState(unitId ?? units[0]?.id ?? '')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<'cash' | 'bank' | 'upi'>('cash')
  const [paidOn, setPaidOn] = useState(today())
  const [utr, setUtr] = useState('')
  const [note, setNote] = useState('')
  const unit = units.find((u) => u.id === uid)

  useEffect(() => {
    if (!open) return
    const u = units.find((x) => x.id === (unitId ?? uid)) ?? units[0]
    setUid(u?.id ?? '')
    setAmount(u && u.outstanding > 0 ? String(u.outstanding) : '')
    setPaidOn(today())
    setUtr('')
    setNote('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, unitId])

  async function submit() {
    const n = toInt(amount)
    if (!uid || n <= 0) return
    const ok = await run(() => recordPayment({ data: { unitId: uid, amount: n, method, paidOn, utr: utr.trim() || undefined, note: note.trim() || undefined } }), {
      success: t('{amount} recorded. Receipt sent to the tenant.', { amount: money(n) }),
    })
    if (ok) onClose()
  }

  return (
    <Sheet title={t('Record a payment')} open={open} onClose={onClose}>
      {units.length === 0 ? (
        <Section>
          <p className="t-sub c2">{t('Once a tenant joins one of your flats, you can record cash or bank payments here.')}</p>
        </Section>
      ) : (
        <>
          <Section footer={unit ? (unit.outstanding > 0 ? t('{amount} is due now. Extra goes to the next months.', { amount: money(unit.outstanding) }) : t('Nothing is due right now; this pays the next months ahead.')) : undefined}>
            <div className="list">
              {!unitId && (
                <div className="field">
                  <label htmlFor="rp-unit">{t('Flat')}</label>
                  <select id="rp-unit" value={uid} onChange={(e) => setUid(e.target.value)}>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label} · {u.tenantName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <Field id="rp-amount" label={t('Amount')} value={amount} onChange={setAmount} inputMode="numeric" placeholder="₹0" />
              <Field id="rp-date" label={t('Received on')} type="date" value={paidOn} onChange={setPaidOn} />
            </div>
          </Section>
          <Section title={t('How it was paid')}>
            <Seg
              value={method}
              onChange={setMethod}
              options={[
                { value: 'cash', label: t('Cash') },
                { value: 'bank', label: t('Bank') },
                { value: 'upi', label: 'UPI' },
              ]}
            />
            <div className="list mt12">
              {method !== 'cash' && <Field id="rp-utr" label={method === 'upi' ? 'UTR' : t('Reference')} value={utr} onChange={setUtr} placeholder={t('Optional')} maxLength={30} />}
              <Field id="rp-note" label={t('Note')} value={note} onChange={setNote} placeholder={t('Optional')} maxLength={200} />
            </div>
          </Section>
          <Section>
            <button className="btn" disabled={busy || toInt(amount) <= 0 || !uid} onClick={() => void submit()}>
              {busy ? t('Saving…') : toInt(amount) > 0 ? t('Record {amount}', { amount: money(toInt(amount)) }) : t('Record payment')}
            </button>
          </Section>
        </>
      )}
    </Sheet>
  )
}

/** Occupied flats across every property, for the record-payment picker. */
export function payableUnits(properties: OwnerData['properties']): PayableUnit[] {
  return properties.flatMap((p) =>
    p.units.filter((u) => u.tenant).map((u) => ({ id: u.id, label: u.label, propertyName: p.name, tenantName: u.tenant!.name, outstanding: u.outstanding })),
  )
}
