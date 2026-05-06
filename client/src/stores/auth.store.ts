import { create } from 'zustand'

export interface User {
  id: number
  name: string
  role: string
  needs_pin_change?: boolean
  isDemo?: boolean
  isSuperAdmin?: boolean
}

interface AuthState {
  user: User | null
  loading: boolean
  setUser: (user: User | null) => void
  setLoading: (loading: boolean) => void
  clearPinChange: () => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  setUser: (user) => set({ user, loading: false }),
  setLoading: (loading) => set({ loading }),
  clearPinChange: () =>
    set((state) => ({
      user: state.user ? { ...state.user, needs_pin_change: false } : null,
    })),
  logout: () => {
    fetch('/api/auth/logout', { method: 'POST' })
    set({ user: null })
  },
}))
