// ============================================================
// Casa App - Shared TypeScript Interfaces
// ============================================================

export interface Household {
  id: number
  name: string
  is_demo: number
  created_at: string
}

export interface User {
  id: number
  household_id: number
  name: string
  email: string | null
  password_hash: string | null
  pin_hash: string
  role: 'admin' | 'member'
  needs_pin_change: number
  is_super_admin: number
  created_at: string
}

export interface Setting {
  key: string
  value: string
  updated_at: string
}

export interface RateHistory {
  id: number
  household_id: number
  rate: number
  effective_from: string
  created_by_user_id: number
  created_at: string
}

export interface WorkerProfile {
  id: number
  household_id: number
  full_name: string
  phone: string | null
  email: string | null
  nif: string | null
  address: string | null
  emergency_contact_name: string | null
  emergency_contact_phone: string | null
  start_date: string | null
  photo_path: string | null
  created_at: string
  updated_at: string
}

export interface ScheduleDefault {
  id: number
  household_id: number
  weekday: number // 0=Sun, 1=Mon, ..., 6=Sat
  default_hours: number
  start_time: string
  end_time: string
}

export interface ScheduleException {
  id: number
  household_id: number
  date: string
  type: 'cancelled' | 'added' | 'moved'
  reason: string | null
  moved_to_date: string | null
  created_by_user_id: number | null
  created_at: string
}

export interface WorkSession {
  id: number
  household_id: number
  date: string
  start_time: string
  end_time: string
  duration_minutes: number
  worker_count: number
  logged_by_user_id: number
  notes: string | null
  created_at: string
  updated_at: string
}

export interface MonthlyPayment {
  id: number
  household_id: number
  year: number
  month: number
  total_hours_minutes: number
  total_amount: number
  due_date: string
  status: 'pending' | 'paid'
  paid_date: string | null
  paid_by_user_id: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface InsurancePolicy {
  id: number
  household_id: number
  company: string
  policy_number: string | null
  coverage_start: string
  coverage_end: string
  premium: number | null
  payment_frequency: string | null
  renewal_date: string | null
  notes: string | null
  created_at: string
}

export interface Document {
  id: number
  household_id: number
  name: string
  file_path: string
  category: string | null
  related_policy_id: number | null
  uploaded_by_user_id: number | null
  uploaded_at: string
}

export interface Holiday {
  date: string
  name: string
}

export interface CalendarDay {
  date: string
  dayOfWeek: number
  isToday: boolean
  isWeekend: boolean
  isHoliday: boolean
  holidayName: string | null
  isScheduled: boolean
  isLogged: boolean
  session: WorkSession | null
  isCancelled: boolean
  cancelReason: string | null
  isExtra: boolean
  isPaymentDay: boolean
  exceptionId: number | null
  scheduledStartTime: string | null
  scheduledEndTime: string | null
}

export interface MonthSummary {
  hoursLogged: number
  hoursExpected: number
  amountAccrued: number
  paymentDueDate: string
  paymentStatus: string
}

export interface CalendarMonth {
  days: CalendarDay[]
  summary: MonthSummary
}

export interface LoginRequest {
  userId: number
  pin: string
}

export interface CreateSessionRequest {
  date: string
  start_time: string
  end_time: string
  worker_count?: number
  notes?: string
}

export interface PaymentCalculation {
  totalMinutes: number
  totalAmount: number
  sessions: WorkSession[]
  rates: { rate: number; effective_from: string }[]
}
