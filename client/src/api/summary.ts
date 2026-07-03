import { apiGet } from './client'

export interface MonthSummary {
  month: string
  session_count: number
  open_session_count: number
  person_hours: number
  amount: number
  rate: number
}

export function getSummary(month?: string): Promise<MonthSummary> {
  return apiGet<MonthSummary>(month ? `/summary?month=${month}` : '/summary')
}
