import { createContext, useContext } from 'react'
import type { Role, SessionUser } from './jwt'
import type { LoginFormData, RegisterFormData } from './schemas'

export interface AuthContextValue {
  isAuthenticated: boolean
  // Decoded from the access token; null when logged out
  user: SessionUser | null
  hasRole: (...roles: Role[]) => boolean
  login: (payload: LoginFormData) => Promise<void>
  // Creates the account, then logs in with the same credentials
  register: (payload: RegisterFormData) => Promise<void>
  logout: () => Promise<void>
  logoutAll: () => Promise<void>
  // Forgets the local session without calling the backend (e.g. after deleting the account)
  endSession: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
