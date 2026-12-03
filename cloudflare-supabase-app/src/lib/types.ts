/** Shapes shared by the UI and the backend (src/server/views.ts builds them from the database). */

export type ChargeStatus = 'paid' | 'due' | 'overdue' | 'partial' | 'pending' | 'upcoming'

export interface Tenant {
  id: string
  fullName: string
  phone: string
  email: string
  unitLabel: string
  propertyName: string
  propertyAddress: string
  owner: { name: string; phone: string; upiId: string; pan?: string }
  caretaker?: { name: string; phone: string }
  memberSince: string
  reminders: boolean
  language: 'en' | 'hi'
}

export interface Lease {
  id: string
  start: string
  end: string
  rent: number
  maintenance: number
  deposit: number
  depositHeld: number
  dueDay: number
  lateFeePerDay: number
  graceDays: number
  escalationPct: number
  nextEscalation: string
  noticeMonths: number
  lockInEnd: string
  signed: boolean
  advanceMonthsAllowed: number
  electricityRate: number
  clauses: { title: string; text: string }[]
}

export interface Charge {
  id: string
  /** YYYY-MM */
  month: string
  dueDate: string
  amount: number
  paid: number
  /** Reported by the tenant, waiting for the owner to confirm. */
  pending: number
  balance: number
  status: ChargeStatus
  advance?: boolean
  lines: { label: string; amount: number; note?: string }[]
}

export interface Payment {
  id: string
  receiptNo: string
  verifyCode?: string
  amount: number
  paidOn: string
  method: 'upi' | 'bank' | 'cash'
  app?: string
  utr?: string
  months: string[]
  status: 'confirmed' | 'pending' | 'rejected'
  onTime: boolean
  lateFee?: number
  note?: string
  screenshotUrl?: string
  unitId: string
  /** Smart checks on the attached screenshot. */
  checks?: { screenshot: boolean; success: boolean; amountMatch: boolean; payeeMatch: boolean; utrMatch: boolean; utrUnique: boolean; verified: boolean; readAmount?: number; readPayee?: string }
  /** Confirmed by autopilot rather than by the owner. */
  autoConfirmed?: boolean
}

export type RequestStatus = 'open' | 'in_progress' | 'done'
export type Priority = 'high' | 'medium' | 'low'
export type Category = 'plumbing' | 'electrical' | 'appliance' | 'carpentry' | 'cleaning' | 'other'

export interface RepairRequest {
  id: string
  unitId: string
  title: string
  details: string
  category: Category
  priority: Priority
  status: RequestStatus
  createdAt: string
  updatedAt: string
  aiSummary?: string
  visit?: { when: string; who: string }
  photos: number
  photoUrls: string[]
  rating?: number
  timeline: { label: string; at?: string; state: 'done' | 'now' | 'next' }[]
  messages: { from: 'me' | 'owner' | 'staff' | 'ai'; name: string; text: string; at: string }[]
}

export interface Doc {
  id: string
  title: string
  sub: string
  kind: string
  icon: string
  color: string
  url?: string
  uploadedBy?: 'owner' | 'tenant'
}

export interface Notice {
  id: string
  title: string
  text: string
  at: string
  icon: string
  color: string
  unread: boolean
  link?: string
}

export interface MeterReading {
  month: string
  units: number
  /** What the meter showed (cumulative kWh), when the owner recorded it. */
  reading?: number
}
