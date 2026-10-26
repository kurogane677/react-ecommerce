import { currentUser, delay } from '@/services/mockDb'
import type { MembershipPaymentService } from './paymentService'

// Paid plans need Midtrans, which only the real backend talks to. Unreachable from the UI
// (the mock offers no tiers); kept so the service shape matches the backend.
async function unavailable(): Promise<never> {
  await delay()
  currentUser()
  throw new Error('Membership payments are only available with the real backend (VITE_USE_MOCK_API=false)')
}

export const mockMembershipPaymentService: MembershipPaymentService = {
  createPayment: unavailable,
  renew: unavailable,
}
