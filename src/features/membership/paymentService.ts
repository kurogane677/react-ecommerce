import { api, MOCK_API_ENABLED, unwrap } from '@/services/api'
import { mockMembershipPaymentService } from './mockPaymentService'
import type { MembershipPayment } from './types'

// Not on the backend yet: the contract is proposed in docs/specs/membership-payment.md.
// The backend creates a Midtrans Snap transaction and activates the membership from the webhook.
const apiMembershipPaymentService = {
  async createPayment(tierId: string): Promise<MembershipPayment> {
    return unwrap<MembershipPayment>(await api.post('/user/membership/payments', { tierId }))
  },
}

export type MembershipPaymentService = typeof apiMembershipPaymentService

// Uses the in-app payment simulator until the endpoint exists and this is 'false'
export const MOCK_MEMBERSHIP_PAYMENT_ENABLED =
  MOCK_API_ENABLED || import.meta.env.VITE_USE_MOCK_MEMBERSHIP_PAYMENT !== 'false'

export const membershipPaymentService: MembershipPaymentService = MOCK_MEMBERSHIP_PAYMENT_ENABLED
  ? mockMembershipPaymentService
  : apiMembershipPaymentService
