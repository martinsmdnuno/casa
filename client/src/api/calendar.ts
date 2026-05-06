import { apiGet, apiPost, apiPut, apiDelete } from './client'

export interface CalendarEvent {
  id: number
  date: string
  type: 'session' | 'holiday' | 'vacation' | 'other'
  title: string
  description?: string
  startTime?: string
  endTime?: string
  allDay: boolean
  sessionId?: number
}

export interface CalendarMonth {
  month: string
  events: CalendarEvent[]
  workingDays: number
  totalHours: number
  totalSessions: number
}

export interface CreateEventData {
  date: string
  type: 'holiday' | 'vacation' | 'other'
  title: string
  description?: string
  startTime?: string
  endTime?: string
  allDay?: boolean
}

export function getCalendarMonth(month: string): Promise<CalendarMonth> {
  return apiGet<CalendarMonth>(`/calendar?month=${month}`)
}

export function getCalendarEvents(startDate: string, endDate: string): Promise<CalendarEvent[]> {
  return apiGet<CalendarEvent[]>(`/calendar/events?start=${startDate}&end=${endDate}`)
}

export function createCalendarEvent(data: CreateEventData): Promise<CalendarEvent> {
  return apiPost<CalendarEvent>('/calendar/events', data)
}

export function updateCalendarEvent(id: number, data: Partial<CreateEventData>): Promise<CalendarEvent> {
  return apiPut<CalendarEvent>(`/calendar/events/${id}`, data)
}

export function deleteCalendarEvent(id: number): Promise<void> {
  return apiDelete(`/calendar/events/${id}`)
}
