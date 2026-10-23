export type { ApiResponse } from '@/services/api'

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
  token: string
}

export interface RegisterPayload {
  token?: string
  id?: string
  username?: string
  email?: string
}
