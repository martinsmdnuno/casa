import { apiGet, apiPut } from './client'

export interface AppSettings {
  hourly_rate: number
  calc_mode: string
  round_minutes: number
}

export function getSettings(): Promise<AppSettings> {
  return apiGet<AppSettings>('/settings')
}

export function updateSettings(data: Partial<Pick<AppSettings, 'hourly_rate' | 'round_minutes'>>): Promise<AppSettings> {
  return apiPut<AppSettings>('/settings', data)
}
