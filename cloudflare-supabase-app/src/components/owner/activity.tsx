/** Icon and colour for each kind of autopilot event (Autopilot screen and a flat's history). */
export const ACTIVITY_KIND: Record<string, { icon: string; color: string }> = {
  confirm: { icon: 'checkCircle', color: 'var(--green-fill)' },
  late_fee: { icon: 'alert', color: 'var(--red-fill)' },
  renew: { icon: 'renew', color: 'var(--indigo)' },
  repair: { icon: 'wrench', color: 'var(--orange)' },
  reminder: { icon: 'calendar', color: 'var(--accent-fill)' },
  digest: { icon: 'sparkle', color: 'var(--purple-fill)' },
}
