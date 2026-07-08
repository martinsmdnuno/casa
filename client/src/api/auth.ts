import { apiGet, apiPost } from './client'

export interface AuthUser {
  id: number
  name: string
  needs_pin_change?: boolean
}

export interface UserOption {
  id: number
  name: string
}

export function getUsers(): Promise<UserOption[]> {
  return apiGet<UserOption[]>('/auth/users')
}

export function login(userId: number, pin: string): Promise<{ user: AuthUser }> {
  return apiPost<{ user: AuthUser }>('/auth/login', { userId, pin })
}

export function logout(): Promise<void> {
  return apiPost<void>('/auth/logout')
}

export function getMe(): Promise<{ user: AuthUser }> {
  return apiGet<{ user: AuthUser }>('/auth/me')
}
