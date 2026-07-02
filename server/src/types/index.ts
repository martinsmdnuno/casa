// ============================================================
// Casa - Tipos partilhados
// ============================================================

export interface User {
  id: number
  name: string
  pin_hash: string
  needs_pin_change: number
  created_at: string
}

export interface Session {
  id: number
  check_in: string // ISO 8601 UTC
  check_out: string | null // NULL = sessão aberta
  num_people: number
  note: string | null
  created_at: string
  updated_at: string
}

export interface Setting {
  key: string
  value: string
  updated_at: string
}

export interface AppSettings {
  hourly_rate: number
  calc_mode: string
  round_minutes: number
}

// Sessão enriquecida com valores calculados, devolvida pela API.
export interface SessionWithTotals extends Session {
  duration_minutes: number // arredondada
  person_hours: number
  amount: number
}

export interface MonthSummary {
  month: string // YYYY-MM
  session_count: number
  open_session_count: number
  person_hours: number
  amount: number
  rate: number
}
