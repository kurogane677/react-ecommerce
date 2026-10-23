import { useSyncExternalStore, type ReactNode } from 'react'
import { isExpired, tokenStorage } from '@/services/tokenStorage'
import { AuthContext, type AuthContextValue } from './AuthContext'
import { decodeAccessToken, type Role } from './jwt'
import { authService } from './service'

export function AuthProvider({ children }: { children: ReactNode }) {
  // Follows token changes from login, background refreshes, 401s and other tabs
  const tokens = useSyncExternalStore(tokenStorage.subscribe, tokenStorage.get)
  // An expired access token is fine (it gets refreshed); an expired refresh token is not
  const session = tokens && !isExpired(tokens.refreshTokenExpiresAt) ? tokens : null
  const user = session ? decodeAccessToken(session.accessToken) : null
  const isAuthenticated = user !== null

  const hasRole = (...roles: Role[]) => roles.some((role) => user?.roles.includes(role) ?? false)

  function endSession() {
    tokenStorage.clear()
  }

  async function login(payload: Parameters<AuthContextValue['login']>[0]) {
    const { tokens: next } = await authService.login(payload)
    tokenStorage.set(next)
  }

  async function register(payload: Parameters<AuthContextValue['register']>[0]) {
    await authService.register(payload)
    await login({ email: payload.email, password: payload.password })
  }

  // The local session ends even if the backend call fails, so logout always works
  async function logout() {
    const refreshToken = tokenStorage.get()?.refreshToken
    try {
      if (refreshToken) await authService.logout(refreshToken)
    } finally {
      endSession()
    }
  }

  async function logoutAll() {
    await authService.logoutAll()
    endSession()
  }

  return (
    <AuthContext value={{ isAuthenticated, user, hasRole, login, register, logout, logoutAll, endSession }}>
      {children}
    </AuthContext>
  )
}
