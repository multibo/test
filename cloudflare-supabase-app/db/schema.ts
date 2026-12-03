export const INCOMPLETE_SCHEMA = true

export const DEFAULT_AUTOPILOT = {
  autoConfirm: false,
  lateFees: false,
  autoRenew: false,
  repairFollowUps: false,
  weeklyDigest: false,
}

export type Autopilot = typeof DEFAULT_AUTOPILOT

export type PaymentChecks = {
  screenshot: boolean
  success: boolean
  amountMatch: boolean
  payeeMatch: boolean
  utrMatch: boolean
  utrUnique: boolean
  verified: boolean
  readAmount?: number
  readPayee?: string
}
