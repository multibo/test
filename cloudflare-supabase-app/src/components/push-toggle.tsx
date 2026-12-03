import { Icon } from './icons'
import { Row, ToggleRow, useToast } from './shell'
import { usePush } from '@/lib/push'
import { errorText } from '@/lib/use-action'

const SUB: Record<string, string> = {
  loading: 'Checking this phone…',
  unsupported: 'This browser can’t show notifications',
  'needs-install': 'Add pOS to your Home Screen first (Share → Add to Home Screen)',
  blocked: 'Blocked in your browser settings for this site',
  off: 'Get reminders and updates on your lock screen',
  on: 'On for this phone',
}

/** "Phone notifications" switch, for both More screens. */
export function PushToggle({ what = 'Rent reminders, receipts and repair updates' }: { what?: string }) {
  const { state, enable, disable } = usePush()
  const toast = useToast()

  if (state === 'unsupported' || state === 'needs-install' || state === 'blocked')
    return <Row icon="bell" iconBg="var(--red-fill)" title="Phone notifications" sub={SUB[state]} />

  return (
    <ToggleRow
      icon="bell"
      iconBg="var(--red-fill)"
      title="Phone notifications"
      sub={state === 'on' ? `${what} arrive on this phone` : SUB[state]}
      checked={state === 'on'}
      disabled={state === 'loading'}
      onChange={async (on) => {
        try {
          if (on) {
            if (await enable()) toast('Notifications on for this phone', 'bell')
          } else {
            await disable()
            toast('Notifications off for this phone', 'bell')
          }
        } catch (e) {
          toast(errorText(e), 'alert')
        }
      }}
    />
  )
}

/** A one-time nudge card on the home screens, shown until notifications are on. */
export function PushNudge({ text }: { text: string }) {
  const { state, enable } = usePush()
  const toast = useToast()
  if (state !== 'off') return null
  return (
    <button
      type="button"
      className="push-nudge"
      onClick={async () => {
        try {
          if (await enable()) toast('Notifications on for this phone', 'bell')
        } catch (e) {
          toast(errorText(e), 'alert')
        }
      }}
    >
      <span className="icon-sq" style={{ background: 'var(--red-fill)' }}>
        <Icon name="bell" />
      </span>
      <span className="grow">
        <b>Turn on phone notifications</b>
        <span>{text}</span>
      </span>
      <span className="pn-cta">Turn on</span>
    </button>
  )
}
