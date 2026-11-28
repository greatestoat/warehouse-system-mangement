import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

import {
  authApi,
  clearSession,
  getStoredAccessToken,
  getStoredUser,
  persistSession,
} from '../services/api'
import type { Role, User } from '../types'
import { getApiErrorMessage } from '../utils/errors'

type AuthContextValue = {
  user: User | null
  isAuthenticated: boolean
  isReady: boolean
  login: (username: string, password: string) => Promise<User>
  logout: () => void
  hasRole: (...roles: Role[]) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

function homePathFor(role: Role): string {
  if (role === 'TECHNICIAN') return '/warehouse'
  return '/dashboard'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const storedUser = getStoredUser()
    const token = getStoredAccessToken()
    return storedUser && token ? storedUser : null
  })
  const [isReady] = useState(true)

  const login = useCallback(async (username: string, password: string) => {
    try {
      const { data } = await authApi.login(username, password)
      persistSession(data.access, data.refresh, data.user)
      setUser(data.user)
      return data.user
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Unable to sign in.'))
    }
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const hasRole = useCallback(
    (...roles: Role[]) => Boolean(user && roles.includes(user.role)),
    [user],
  )

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isReady,
      login,
      logout,
      hasRole,
    }),
    [user, isReady, login, logout, hasRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export { homePathFor }
