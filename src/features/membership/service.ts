import { api, MOCK_API_ENABLED, unwrap } from '@/services/api'
import { mockMembershipService } from './mockService'
import type { Membership } from './types'

const apiMembershipService = {
  // 204 without a body when the user has never had a membership
  async getMembership(): Promise<Membership | null> {
    const response = await api.get('/user/membership')
    return response.status === 204 || !response.data ? null : unwrap<Membership>(response)
  },
  // Replaces (expires) the current membership; the new one runs for one month
  async activate(tierId: string): Promise<Membership> {
    return unwrap<Membership>(await api.post('/user/membership', { tierId }))
  },
  async suspend(): Promise<void> {
    await api.post('/user/membership/suspend')
  },
}

export type MembershipService = typeof apiMembershipService

export const membershipService: MembershipService = MOCK_API_ENABLED ? mockMembershipService : apiMembershipService
