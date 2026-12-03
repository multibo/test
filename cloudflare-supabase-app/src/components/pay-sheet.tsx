import { Link } from '@tanstack/react-router'
import QRCode from 'qrcode'
import { useEffect, useMemo, useRef, useState } from 'react'

import { Icon } from './icons'
import { Section, Sheet, useToast } from './shell'
import { dateLabel, firstName, money, monthLabel, upiLink, waLink } from '@/lib/format'
import { useTenantStore } from '@/lib/store'
import { readPaymentScreenshot, reportPayment } from '@/lib/tenant.functions'
import { errorText, formData, useAction } from '@/lib/use-action'

type Step = 'pick' | 'pay' | 'proof' | 'sent'

const APPS = [
  { name: 'Google Pay', color: '#1a73e8' },
  { name: 'PhonePe', color: '#5f259f' },
  { name: 'Paytm', color: '#00baf2' },
  { name: 'BHIM', color: '#f37021' },
]

export function PaySheet({ open, onClose, startWith }: { open: boolean; onClose: () => void; startWith?: 'pick' }) {
  const { charges, tenant, lease } = useTenantStore()
  const toast = useToast()
  const { run, busy } = useAction()
  const payable = useMemo(() => charges.filter((c) => c.balance > 0).slice(0, 1 + lease.advanceMonthsAllowed), [charges, lease])
  const [through, setThrough] = useState(0)
  const [step, setStep] = useState<Step>('pay')
  const [showQr, setShowQr] = useState(false)
  const [qr, setQr] = useState('')
  const [utr, setUtr] = useState('')
  const [app, setApp] = useState<string>('Google Pay')
  const [reading, setReading] = useState(false)
  const [shot, setShot] = useState<string | null>(null)
  const [shotKey, setShotKey] = useState<string | undefined>(undefined)
  const [sent, setSent] = useState<{ amount: number; note: string; id: string; auto: boolean } | null>(null)
  const [err, setErr] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setStep(startWith ?? 'pay')
      setThrough(0)
      setUtr('')
      setShot(null)
      setShotKey(undefined)
      setSent(null)
      setShowQr(false)
      setErr('')
    }
  }, [open, startWith])

  const selected = payable.slice(0, through + 1)
  const amount = selected.reduce((s, c) => s + c.balance, 0)
  const note = `Rent ${selected.map((c) => monthLabel(c.month, true)).join('+')} ${tenant.unitLabel}`
  const link = upiLink({ vpa: tenant.owner.upiId, name: tenant.owner.name, amount, note })
  const owner = firstName(tenant.owner.name)

  useEffect(() => {
    if (!showQr) return
    QRCode.toDataURL(link, { margin: 0, width: 352, color: { dark: '#0b0b0f', light: '#ffffff' } }).then(setQr)
  }, [showQr, link])

  async function onShot(f?: File) {
    if (!f) return
    if (!f.type.startsWith('image/')) return setErr('Choose a screenshot image.')
    if (f.size > 8 * 1024 * 1024) return setErr('That screenshot is over 8 MB. Try a smaller one.')
    setShot(URL.createObjectURL(f))
    setReading(true)
    setErr('')
    try {
      const r = await readPaymentScreenshot({ data: formData({ file: f }) })
      setShotKey(r.key)
      if (r.utr) {
        setUtr((cur) => cur || r.utr!)
        toast('UTR read from your screenshot', 'sparkle')
      } else if (!r.read) {
        toast('Screenshot attached. Type the UTR if you have it.', 'image')
      } else {
        toast('Screenshot attached. We couldn’t read a UTR, so type it in.', 'image')
      }
      if (r.read && r.amount && r.amount !== amount) setErr(`The screenshot shows ${money(r.amount)}, not ${money(amount)}. Check you picked the right months.`)
      if (r.read && r.status === 'failed') setErr('This screenshot looks like a failed payment. Check your UPI app before reporting it.')
    } catch (e) {
      setShot(null)
      setErr(errorText(e))
    } finally {
      setReading(false)
    }
  }

  async function submit() {
    const clean = utr.replace(/\s/g, '')
    if (clean && !/^[A-Za-z0-9]{6,22}$/.test(clean)) return setErr('A UTR is 12 digits, shown in your payment app under the transaction.')
    setErr('')
    const done = await run(() => reportPayment({ data: { chargeIds: selected.map((c) => c.id), amount, utr: clean || undefined, method: 'upi', app, screenshotKey: shotKey } }), {
      onError: setErr,
    })
    if (done) {
      setSent({ amount, note, id: done.id, auto: done.autoConfirmed })
      setStep('sent')
      if (done.autoConfirmed) toast('Verified from your screenshot. Receipt ready.', 'sparkle')
    }
  }

  if (!payable.length && step !== 'sent')
    return (
      <Sheet title="Pay rent" open={open} onClose={onClose}>
        <Section>
          <div className="card center-text">
            <div className="paid-check">
              <Icon name="check" />
            </div>
            <p className="t-headline mt16">Every month is paid as far ahead as your lease allows.</p>
          </div>
        </Section>
      </Sheet>
    )

  return (
    <Sheet title={step === 'sent' ? 'Sent' : step === 'pick' ? 'Pay several months' : 'Pay rent'} open={open} onClose={onClose}>
      {step === 'pick' && (
        <Section footer="It goes to the oldest month first. One receipt covers every month in the payment.">
          <div className="list month-pick">
            {payable.map((c, i) => (
              <button
                key={c.id}
                type="button"
                className={`row month-row ${i <= through ? 'on' : ''} ${i === through ? 'end-pick' : ''}`}
                onClick={() => setThrough(i)}
              >
                <span className="mp-tick">{i <= through && <Icon name="check" />}</span>
                <span className="grow">
                  <span className="title" style={{ display: 'block' }}>
                    {monthLabel(c.month)}
                  </span>
                  <span className="sub" style={{ display: 'block' }}>
                    {c.advance ? 'Advance' : `Due ${dateLabel(c.dueDate, true)}`}
                  </span>
                </span>
                <span className="end">
                  <span className="num w6">{money(c.balance)}</span>
                </span>
              </button>
            ))}
          </div>
          <button className="btn mt16" onClick={() => setStep('pay')}>
            Continue · {money(amount)}
          </button>
        </Section>
      )}

      {step === 'pay' && (
        <>
          <Section>
            <div className="hero due-hero upi-hero center-text">
              <div className="t-sub w6 due-k">
                {selected.length === 1 ? monthLabel(selected[0].month) : `${selected.length} months · ${monthLabel(selected[0].month, true)}–${monthLabel(selected.at(-1)!.month, true)}`}
              </div>
              <div className="amount mt8 money">{money(amount)}</div>
              <div className="t-sub c2 mt8">
                To {tenant.owner.name} · {tenant.owner.upiId}
              </div>
              <a className="btn mt16 pay-btn" href={link} style={{ textDecoration: 'none' }}>
                <Icon name="rupee" /> Pay with UPI app
              </a>
              <button className="qr-toggle" onClick={() => setShowQr((v) => !v)}>
                <Icon name="qr" /> {showQr ? 'Hide QR code' : 'Scan from another phone'}
              </button>
              {showQr && (
                <div className="qr-box">
                  {qr && <img src={qr} alt={`UPI QR code to pay ${money(amount)} to ${tenant.owner.name}`} width={176} height={176} />}
                </div>
              )}
              <div className="confidence" style={{ justifyContent: 'center' }}>
                <Icon name="shield" /> Goes straight to {owner}’s bank. pOS never holds your money.
              </div>
            </div>
          </Section>
          {payable.length > 1 && (
            <Section>
              <button className="pay-ahead-link" onClick={() => setStep('pick')}>
                {selected.length > 1 ? 'Change months' : 'Pay several months at once'}
              </button>
            </Section>
          )}
          <Section>
            <button className="btn tinted" onClick={() => setStep('proof')}>
              I’ve paid · tell {owner}
            </button>
          </Section>
        </>
      )}

      {step === 'proof' && (
        <>
          <Section title="Which app did you use?">
            <div className="cat-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))' }}>
              {APPS.map((a) => (
                <button key={a.name} type="button" aria-pressed={app === a.name} onClick={() => setApp(a.name)}>
                  <span className="icon-sq" style={{ background: a.color }}>
                    <Icon name="device" />
                  </span>
                  {a.name}
                </button>
              ))}
            </div>
          </Section>
          <Section footer="Attach the payment screenshot: pOS Assist reads the UTR for you and checks the payment, so it can be confirmed instantly.">
            <div className="list">
              <button type="button" className="row" onClick={() => fileRef.current?.click()}>
                {shot ? (
                  <img className="thumb-sm" src={shot} alt="Payment screenshot" />
                ) : (
                  <span className="icon-sq" style={{ background: 'linear-gradient(140deg, var(--accent-fill), var(--purple-fill))' }}>
                    <Icon name="sparkle" />
                  </span>
                )}
                <span className="grow">
                  <span className="title" style={{ display: 'block' }}>
                    {reading ? 'Reading screenshot…' : shot ? 'Screenshot attached' : 'Add payment screenshot'}
                  </span>
                  <span className="sub" style={{ display: 'block' }}>
                    AI fills in the UTR and verifies it
                  </span>
                </span>
                <Icon name="camera" className="chev" />
              </button>
              <div className="field">
                <label htmlFor="utr">UTR</label>
                <input id="utr" inputMode="text" placeholder="12-digit number" value={utr} onChange={(e) => setUtr(e.target.value)} maxLength={22} />
              </div>
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onShot(e.target.files?.[0])} />
            {err && (
              <div className="banner mt12">
                <Icon name="alert" />
                <span className="grow">{err}</span>
              </div>
            )}
          </Section>
          <Section>
            <button className="btn" onClick={submit} disabled={reading || busy}>
              {busy ? 'Sending…' : `Yes, it’s paid · ${money(amount)}`}
            </button>
          </Section>
        </>
      )}

      {step === 'sent' && sent?.auto && (
        <Section>
          <div className="hero paid-hero center-text">
            <div className="paid-check">
              <Icon name="check" />
            </div>
            <h2 className="t-title2 mt16">{money(sent.amount)} confirmed</h2>
            <p className="t-sub c2 mt8">Your screenshot matched the amount, {owner}’s UPI and a new UTR, so your receipt was issued instantly.</p>
            <div className="wait-steps mt16">
              <span className="ws done">
                <Icon name="check" /> Paid
              </span>
              <i />
              <span className="ws done">
                <Icon name="sparkle" /> Verified
              </span>
              <i />
              <span className="ws done">
                <Icon name="receipt" /> Receipt
              </span>
            </div>
            <div className="btn-row mt24">
              <Link to="/payments/$paymentId" params={{ paymentId: sent.id }} className="btn md" style={{ textDecoration: 'none' }} onClick={onClose}>
                <Icon name="receipt" /> View receipt
              </Link>
              <button className="btn md gray" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        </Section>
      )}

      {step === 'sent' && sent && !sent.auto && (
        <Section>
          <div className="hero paid-hero center-text">
            <div className="paid-check sent-check">
              <Icon name="send" />
            </div>
            <h2 className="t-title2 mt16">{money(sent.amount)} sent to {owner}</h2>
            <p className="t-sub c2 mt8">You’ll get a receipt as soon as {owner} sees it in their bank and confirms.</p>
            <div className="wait-steps mt16">
              <span className="ws done">
                <Icon name="check" /> Paid
              </span>
              <i />
              <span className="ws now">
                <Icon name="clock" /> {owner} confirms
              </span>
              <i />
              <span className="ws">Receipt</span>
            </div>
            <div className="btn-row mt24">
              <a
                className="btn md whatsapp"
                href={waLink(tenant.owner.phone, `Hi ${owner}, I've paid ${money(sent.amount)} for ${sent.note}${utr ? ` (UTR ${utr})` : ''}. I've marked it in pOS. Thank you! – ${firstName(tenant.fullName)}`)}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <Icon name="chat" /> Tell on WhatsApp
              </a>
              <button className="btn md gray" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        </Section>
      )}
    </Sheet>
  )
}
