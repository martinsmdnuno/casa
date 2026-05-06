import { apiGet, apiPut } from './client'

export interface Worker {
  id: number
  name: string
  phone?: string
  email?: string
  nif?: string
  niss?: string
  address?: string
  hourlyRate: number
  startDate: string
  contractType?: string
  notes?: string
  active: boolean
}

export interface WorkerSchedule {
  id: number
  workerId: number
  dayOfWeek: number
  startTime: string
  endTime: string
  active: boolean
}

export interface WorkerStats {
  totalSessions: number
  completedSessions: number
  cancelledSessions: number
  totalHours: number
  totalEarnings: number
  averagePerSession: number
  currentMonth: {
    sessions: number
    hours: number
    earnings: number
  }
}

export function getWorker(): Promise<Worker> {
  return apiGet<Worker>('/worker')
}

export function updateWorker(data: Partial<Worker>): Promise<Worker> {
  return apiPut<Worker>('/worker', data)
}

export function getWorkerSchedule(): Promise<WorkerSchedule[]> {
  return apiGet<WorkerSchedule[]>('/worker/schedule')
}

export function updateWorkerSchedule(schedule: Partial<WorkerSchedule>[]): Promise<WorkerSchedule[]> {
  return apiPut<WorkerSchedule[]>('/worker/schedule', { schedule })
}

export function getWorkerStats(year?: number): Promise<WorkerStats> {
  const query = year ? `?year=${year}` : ''
  return apiGet<WorkerStats>(`/worker/stats${query}`)
}
