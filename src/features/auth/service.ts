import { api, unwrap } from '@/services/api'
import type { LoginPayload, RegisterPayload, UserProfile } from '@/features/auth/types'
import type { LoginFormData, RegisterFormData } from '@/features/auth/schemas'

export const authService = {
  async login(payload: LoginFormData): Promise<LoginPayload> {
    return unwrap<LoginPayload>(await api.post('/auth/login', payload))
  },

  async register(payload: RegisterFormData): Promise<RegisterPayload> {
    return unwrap<RegisterPayload>(await api.post('/auth/register', payload))
  },

  async getCurrentUser(): Promise<UserProfile> {
    return unwrap<UserProfile>(await api.get('/user/current'))
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout', {})
  },
}
