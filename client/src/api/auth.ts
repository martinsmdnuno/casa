import { apiGet, apiPost } from './client'

export interface AuthUser {
  id: number
  name: string
  role: string
}

export interface LoginResponse {
  user: AuthUser
}

export function login(userId: number, pin: string): Promise<LoginResponse> {
  return apiPost<LoginResponse>('/auth/login', { userId, pin })
}

export function logout(): Promise<void> {
  return apiPost<void>('/auth/logout')
}

export function getMe(): Promise<AuthUser> {
  return apiGet<AuthUser>('/auth/me')
}
