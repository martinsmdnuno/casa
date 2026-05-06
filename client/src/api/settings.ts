import { apiGet, apiPut } from './client'

export interface AppSettings {
  hourlyRate: number
  defaultSessionDuration: number
  currency: string
  language: string
  notificationsEnabled: boolean
  reminderTime: number // minutes before session
  theme: 'light' | 'dark' | 'auto'
  weekStartsOn: 0 | 1 // 0 = Sunday, 1 = Monday
}

export interface HouseholdSettings {
  address: string
  clientName: string
  clientPhone?: string
  clientEmail?: string
  clientNif?: string
  notes?: string
}

export function getSettings(): Promise<AppSettings> {
  return apiGet<AppSettings>('/settings')
}

export function updateSettings(data: Partial<AppSettings>): Promise<AppSettings> {
  return apiPut<AppSettings>('/settings', data)
}

export function getHouseholdSettings(): Promise<HouseholdSettings> {
  return apiGet<HouseholdSettings>('/settings/household')
}

export function updateHouseholdSettings(data: Partial<HouseholdSettings>): Promise<HouseholdSettings> {
  return apiPut<HouseholdSettings>('/settings/household', data)
}
