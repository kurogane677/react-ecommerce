export type { ApiResponse } from '@/services/api'
export type { AuthTokens } from '@/services/tokenStorage'
import type { AuthTokens } from '@/services/tokenStorage'

export interface UserProfile {
  id: string
  fullName: string
  username: string
  email: string
  avatarUrl: string | null
  emailVerified: boolean
  createdAt: string
}

export interface LoginPayload {
  tokens: AuthTokens
  username: string
  email: string
}
