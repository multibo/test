import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import { ACTIVITY_KIND } from '@/components/owner/activity'
import { PushToggle } from '@/components/push-toggle'
import { Col, Columns, Empty, Page, Row, Section, ToggleRow } from '@/components/shell'
import { money } from '@/lib/format'
import { useI18n } from '@/lib/i18n'
import { setAutopilot } from '@/lib/owner.functions'
import { useOwner } from '@/lib/owner-store'
import { useAction } from '@/lib/use-action'

export const Route = createFileRoute('/owner/autopilot')({
  head: () => ({ meta: [{ title: 'Autopilot · pOS Owner' }] }),
  component: AutopilotScreen,
})

type Key = 'autoConfirm' | 'lateFees' | 'autoRenew' | 'repairFollowUps' | 'weeklyDigest'

const SETTINGS: { key: Key; icon: string; color: string; title: string; sub: string }[] = [
  {
    key: 'autoConfirm',
    icon: 'sparkle',
    color: 'var(--green-fill)',
    title: 'Confirm verified UPI payments',
    sub: 'When the screenshot shows a successful payment of the exact amount to you, with a UTR never used before, the receipt is issued instantly. You can undo it.',
  },
  {
    key: 'lateFees',
    icon: 'alert',
    color: 'var(--red-fill)',
    title: 'Add late fees',
    sub: 'The lease’s daily late fee is added to overdue bills after the grace period, up to 30 days. Flats with no late fee are never charged.',
  },
  {
    key: 'autoRenew',
    icon: 'fileSignature',
    color: 'var(--indigo)',
    title: 'Renew leases',
    sub: 'A week before a lease ends it renews for the same length on the same terms, or on the length and rent you set on the flat’s page, and bills carry on. Both of you are told 30 days ahead.',
  },
  {
    key: 'repairFollowUps',
    icon: 'wrench',
    color: 'var(--orange)',
    title: 'Follow up on repairs',
    sub: 'Nudges you about requests waiting over a day, and asks the tenant whether a visit fixed the problem.',
  },
  {
    key: 'weeklyDigest',
    icon: 'calendar',
    color: 'var(--purple-fill)',
    title: 'Monday summary',
    sub: 'Rent collected, what’s still due, open repairs and what autopilot did, every Monday morning.',
  },
]

function AutopilotScreen() {
  const { autopilot, activity, today } = useOwner()
  const { fmt } = useI18n()
  const { run } = useAction()
  const [prefs, setPrefs] = useState(autopilot)
  const month = today.slice(0, 7)
  const thisMonth = activity.filter((a) => a.at.slice(0, 7) === month)
  const confirmed = thisMonth.filter((a) => a.kind === 'confirm')
  const reminders = thisMonth.filter((a) => a.kind === 'reminder').length
  const onCount = SETTINGS.filter((s) => prefs[s.key]).length

  async function toggle(key: Key, on: boolean) {
    setPrefs((p) => ({ ...p, [key]: on }))
    const ok = await run(() => setAutopilot({ data: { [key]: on } }), { success: on ? 'Autopilot will handle it' : 'Turned off' })
    if (!ok) setPrefs((p) => ({ ...p, [key]: !on }))
  }

  return (
    <Page title="Autopilot" eyebrow={`${onCount} of ${SETTINGS.length} on`} back="/owner/more" wide>
      <Columns>
        <Col>
          <Section>
            <div className="autopilot-card">
              <div className="ap-top">
                <span className="ap-ic">
                  <Icon name="sparkle" />
                </span>
                <div className="grow">
                  <b className="t-headline">Rent on autopilot</b>
                  <div className="t-sub c2">Bills, reminders, receipts and follow-ups happen on their own. You step in only when something needs you.</div>
                </div>
              </div>
              <div className="ap-stats">
                <div>
                  <div className="k">Auto-confirmed</div>
                  <div className="v">{confirmed.length}</div>
                </div>
                <div>
                  <div className="k">Worth</div>
                  <div className="v money">{money(confirmed.reduce((s, a) => s + (a.amount ?? 0), 0))}</div>
                </div>
                <div>
                  <div className="k">Reminders</div>
                  <div className="v">{reminders}</div>
                </div>
              </div>
              <div className="t-foot c2 mt12">This month, {fmt.month(month)}.</div>
            </div>
          </Section>

          <Section title="What autopilot does" footer="Monthly bills, annual rent increases and reminders to tenants (3 days before, on the day and when overdue) always run automatically.">
            <div className="list icons">
              {SETTINGS.map((s) => (
                <ToggleRow key={s.key} icon={s.icon} iconBg={s.color} title={s.title} sub={s.sub} checked={prefs[s.key]} onChange={(on) => void toggle(s.key, on)} />
              ))}
            </div>
          </Section>
        </Col>
        <Col>
          <Section title="Notifications" footer="Payments, repairs and reminders reach your phone the moment they happen, even with the app closed.">
            <div className="list icons">
              <PushToggle what="Payments, repairs and summaries" />
            </div>
          </Section>

          <Section title="Activity">
            {activity.length === 0 ? (
              <div className="card">
                <Empty icon="sparkle" title="Nothing yet" text="When autopilot confirms a payment, adds a late fee, renews a lease or chases a repair, it shows up here." />
              </div>
            ) : (
              <div className="list icons">
                {activity.map((a) => (
                  <Row
                    key={a.id}
                    icon={ACTIVITY_KIND[a.kind]?.icon ?? 'sparkle'}
                    iconBg={ACTIVITY_KIND[a.kind]?.color ?? 'var(--accent-fill)'}
                    title={a.title}
                    sub={`${a.text ? `${a.text} · ` : ''}${fmt.date(a.at)}`}
                    chevron={!!a.link}
                    to={a.link}
                  />
                ))}
              </div>
            )}
          </Section>
        </Col>
      </Columns>
    </Page>
  )
}
