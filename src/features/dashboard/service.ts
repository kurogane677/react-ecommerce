import { api, unwrap } from '@/services/api'
import type { Address, AddressPayload, DashboardProfile, ProfileUpdatePayload } from './types'

export const dashboardService = {
  async getProfile(): Promise<DashboardProfile> {
    return unwrap<DashboardProfile>(await api.get('/user/current'))
  },
  // Only sends the fields given, so an omitted avatarUrl is left untouched
  async updateProfile(profile: ProfileUpdatePayload): Promise<DashboardProfile> {
    return unwrap<DashboardProfile>(await api.put('/user/current', profile))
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
