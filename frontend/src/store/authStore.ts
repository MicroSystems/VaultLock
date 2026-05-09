import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authApi } from '@/api'

export interface User {
  id: number
  name: string
  email: string
  email_verified: boolean
  avatar?: string
  role: 'user' | 'admin'
  two_factor_enabled: boolean
  last_login_at?: string
}

interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  setAuth: (user: User, token: string) => void
  clearAuth: () => void
  fetchMe: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,

      setAuth: (user, token) => {
        localStorage.setItem('vaultlock_token', token)
        set({ user, token, isAuthenticated: true })
      },

      clearAuth: () => {
        localStorage.removeItem('vaultlock_token')
        set({ user: null, token: null, isAuthenticated: false })
      },

      fetchMe: async () => {
        try {
          set({ isLoading: true })
          const res = await authApi.me()
          set({ user: res.data.user, isAuthenticated: true })
        } catch {
          get().clearAuth()
        } finally {
          set({ isLoading: false })
        }
      },
    }),
    {
      name: 'vaultlock-auth',
      partialize: (state) => ({ token: state.token }),
    }
  )
)
