import { apiGet, apiPost, apiPut, apiDelete } from './client'

export interface Session {
  id: number
  date: string
  startTime: string
  endTime: string
  duration: number
  status: 'scheduled' | 'completed' | 'cancelled'
  cancellationReason?: string
  notes?: string
  clientId: number
  clientName: string
  workerId: number
  workerName: string
  hourlyRate: number
  totalAmount: number
  paymentStatus: 'pending' | 'paid'
  createdAt: string
  updatedAt: string
}

export interface CreateSessionData {
  date: string
  startTime: string
  endTime: string
  duration: number
  clientId: number
  workerId: number
  hourlyRate: number
  notes?: string
}

export interface UpdateSessionData {
  date?: string
  startTime?: string
  endTime?: string
  duration?: number
  status?: 'scheduled' | 'completed' | 'cancelled'
  cancellationReason?: string
  notes?: string
  hourlyRate?: number
}

export function getSessions(month: string): Promise<Session[]> {
  return apiGet<Session[]>(`/sessions?month=${month}`)
}

export function getSession(id: number): Promise<Session> {
  return apiGet<Session>(`/sessions/${id}`)
}

export function createSession(data: CreateSessionData): Promise<Session> {
  return apiPost<Session>('/sessions', data)
}

export function updateSession(id: number, data: UpdateSessionData): Promise<Session> {
  return apiPut<Session>(`/sessions/${id}`, data)
}

export function deleteSession(id: number): Promise<void> {
  return apiDelete(`/sessions/${id}`)
}

export function completeSession(id: number): Promise<Session> {
  return apiPut<Session>(`/sessions/${id}/complete`, {})
}

export function cancelSession(id: number, reason: string): Promise<Session> {
  return apiPut<Session>(`/sessions/${id}/cancel`, { reason })
}
