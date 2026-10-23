import { isAxiosError } from 'axios'
import { api, DEVICE_NAME, MOCK_API_ENABLED, unwrap } from '@/services/api'
import { mockAuthService } from './mockService'
import type { LoginPayload } from '@/features/auth/types'
import type { LoginFormData, RegisterFormData } from '@/features/auth/schemas'

const deviceHeaders = { headers: { 'X-Device-Name': DEVICE_NAME } }

const apiAuthService = {
  async login(payload: LoginFormData): Promise<LoginPayload> {
    try {
      return unwrap<LoginPayload>(await api.post('/auth/login', payload, deviceHeaders))
    } catch (error) {
      // The backend answers bad credentials with a bare "Unauthorized"
      if (isAxiosError(error) && error.response?.status === 401) throw new Error('Incorrect email or password', { cause: error })
      throw error
    }
  },
  async register(payload: RegisterFormData): Promise<void> {
    await api.post('/auth/register', payload)
  },
  async logout(refreshToken: string): Promise<void> {
    await api.post('/auth/logout', { refreshToken })
  },
  async logoutAll(): Promise<void> {
    await api.post('/auth/logout-all')
  },
}

export type AuthService = typeof apiAuthService

export const authService: AuthService = MOCK_API_ENABLED ? mockAuthService : apiAuthService
