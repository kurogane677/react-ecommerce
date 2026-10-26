import { api, MOCK_API_ENABLED, unwrap } from '@/services/api'
import { mockMembershipPaymentService } from './mockPaymentService'
import type { MembershipPayment } from './types'

const apiMembershipPaymentService = {
  // Creates a Midtrans Snap transaction (docs/specs/membership-payment.md). The backend activates
  // the membership from the verified webhook; free tiers answer 400 and use POST /user/membership.
  async createPayment(tierId: string): Promise<MembershipPayment> {
    return unwrap<MembershipPayment>(await api.post('/user/membership/pay', { tierId }))
  },
}

export type MembershipPaymentService = typeof apiMembershipPaymentService

export const membershipPaymentService: MembershipPaymentService = MOCK_API_ENABLED
  ? mockMembershipPaymentService
  : apiMembershipPaymentService
