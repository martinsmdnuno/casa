import { apiGet, apiPost, apiPut, apiDelete } from './client'

export interface Session {
  id: number
  check_in: string
  check_out: string | null
  num_people: number
  note: string | null
  duration_minutes: number
  person_hours: number
  amount: number
  created_at: string
  updated_at: string
}

export interface CreateSessionData {
  check_in?: string
  check_out?: string | null
  num_people?: number
  note?: string | null
}

export interface UpdateSessionData {
  check_in?: string
  check_out?: string | null
  num_people?: number
  note?: string | null
}

export function getSessions(month: string): Promise<Session[]> {
  return apiGet<Session[]>(`/sessions?month=${month}`)
}

export function getOpenSession(): Promise<Session | null> {
  return apiGet<Session | null>('/sessions/open')
}

export function createSession(data: CreateSessionData): Promise<Session> {
  return apiPost<Session>('/sessions', data)
}

export function updateSession(id: number, data: UpdateSessionData): Promise<Session> {
  return apiPut<Session>(`/sessions/${id}`, data)
}

export function checkoutSession(id: number, checkOut?: string): Promise<Session> {
  return apiPost<Session>(`/sessions/${id}/checkout`, checkOut ? { check_out: checkOut } : {})
}

export function deleteSession(id: number): Promise<void> {
  return apiDelete(`/sessions/${id}`)
}
