/** An error whose message is safe and useful to show the person using the app. Anything else is masked. */
export class UserError extends Error {
  readonly expose = true
  constructor(message: string) {
    super(message)
    this.name = 'UserError'
  }
}

export const isUserError = (e: unknown): e is UserError => e instanceof Error && (e as { expose?: boolean }).expose === true

/** First message from a Standard Schema / zod issue list, which TanStack Start throws as JSON text. */
export function validationMessage(e: unknown): string | null {
  if (!(e instanceof Error)) return null
  const raw = e.message.trim()
  if (!raw.startsWith('[')) return null
  try {
    const issues = JSON.parse(raw) as { message?: string }[]
    const msg = issues.find((i) => typeof i.message === 'string')?.message
    if (!msg) return 'Please check the form and try again.'
    // Zod's built-in messages ("Too small: expected string to have >=2 characters") aren't written for people.
    return /^(Invalid|Too (small|big)|Expected|Required)/i.test(msg) ? 'Please check the form and try again.' : msg
  } catch {
    return null
  }
}
