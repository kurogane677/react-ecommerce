import { isAxiosError } from 'axios'
import { api, MOCK_API_ENABLED, unwrap } from '@/services/api'
import { mockDashboardService } from './mockService'
import type { Address, AddressPayload, ChangePasswordPayload, DashboardProfile, ProfileUpdatePayload } from './types'

const apiDashboardService = {
  async getProfile(): Promise<DashboardProfile> {
    return unwrap<DashboardProfile>(await api.get('/user/current'))
  },
  // Only sends the fields given, so an omitted avatarUrl is left untouched
  async updateProfile(profile: ProfileUpdatePayload): Promise<DashboardProfile> {
    return unwrap<DashboardProfile>(await api.put('/user/current', profile))
  },
  // The access token was refreshed before sending, so a 401 here means a wrong current password
  async changePassword({ currentPassword, newPassword }: ChangePasswordPayload): Promise<void> {
    try {
      await api.put('/user/current/security/password', { currentPassword, newPassword }, { expectedAuthError: true })
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) throw new Error('Current password is incorrect', { cause: error })
      throw error
    }
  },
  // Soft delete on the backend; the account can no longer log in afterwards
  async deleteAccount(): Promise<void> {
    await api.delete('/user/current')
  },
  async getAddresses(): Promise<Address[]> {
    return unwrap<Address[]>(await api.get('/user/address'))
  },
  async createAddress(payload: AddressPayload): Promise<Address> {
    return unwrap<Address>(await api.post('/user/address', payload))
  },
  async updateAddress(id: string, payload: AddressPayload): Promise<Address> {
    return unwrap<Address>(await api.put(`/user/address/${id}`, payload))
  },
  async deleteAddress(id: string): Promise<void> {
    await api.delete(`/user/address/${id}`)
  },
}

export type DashboardService = typeof apiDashboardService

export const dashboardService: DashboardService = MOCK_API_ENABLED ? mockDashboardService : apiDashboardService
