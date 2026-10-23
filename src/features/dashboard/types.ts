import type { UserProfile } from '@/features/auth/types'

export type DashboardProfile = UserProfile

export type ProfileUpdatePayload = Pick<UserProfile, 'fullName' | 'username' | 'email'> &
  Partial<Pick<UserProfile, 'avatarUrl'>>

export interface ChangePasswordPayload {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export interface Address {
  id: string
  label: string | null
  line1: string
  line2: string | null
  city: string
  state: string | null
  postalCode: string | null
  country: string
  isDefault: boolean
}

export interface AddressPayload {
  label: string
  line1: string
  line2: string
  city: string
  state: string
  postalCode: string
  country: string
  isDefault: boolean
}
