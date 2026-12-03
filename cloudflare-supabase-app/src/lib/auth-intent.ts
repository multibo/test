/** Remembered across the email-confirmation round trip, so people land back where they started. */
export const PENDING_INVITE = 'pos.invite'
export const PENDING_ROLE = 'pos.intent'

export function remember(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* private mode: the person just re-enters the code */
  }
}

export function recall(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
