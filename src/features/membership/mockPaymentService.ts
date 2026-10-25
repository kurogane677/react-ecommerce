import { decodeAccessToken } from '@/features/auth/jwt'
import { handleUnauthorized } from '@/services/api'
import { delay, mockDb, persist } from '@/services/mockDb'
import { tokenStorage } from '@/services/tokenStorage'
import type { MembershipPaymentService } from './paymentService'
import { membershipService } from './service'
import type { MembershipPayment } from './types'

export const SIMULATOR_PATH = '/membership/payment/simulator'

// Reads the user from the token rather than mock users, so it also works with a real backend login
function requireUserId() {
  const userId = decodeAccessToken(tokenStorage.get()?.accessToken ?? '')?.id
  if (!userId) {
    handleUnauthorized()
    throw new Error('Your session has ended. Please log in again.')
  }
  return userId
}

function strip(stored: MembershipPayment & { userId: string }): MembershipPayment {
  const payment: MembershipPayment & { userId?: string } = { ...stored }
  delete payment.userId
  return payment
}

function findOwn(paymentId: string) {
  const userId = requireUserId()
  const payment = mockDb.membershipPayments.find((item) => item.id === paymentId && item.userId === userId)
  if (!payment) throw new Error('Payment not found')
  return payment
}

// Stands in for the backend + Midtrans Snap: the "payment page" is SIMULATOR_PATH
export const mockMembershipPaymentService: MembershipPaymentService = {
  async createPayment(tierId) {
    const userId = requireUserId()
    // The real tier list (or the mock one), so amounts match whichever backend is in use
    const tier = (await membershipService.getTiers()).find((item) => item.id === tierId)
    if (!tier) throw new Error('Membership tier not found')
    await delay()
    const id = crypto.randomUUID()
    const payment = {
      id,
      userId,
      tierId,
      amount: tier.monthlyPrice,
      status: 'PENDING' as const,
      snapToken: null,
      redirectUrl: `${SIMULATOR_PATH}?payment=${id}`,
      createdAt: new Date().toISOString(),
    }
    mockDb.membershipPayments.push(payment)
    persist()
    return strip(payment)
  },
}

// Simulator-only operations; the real flow has no client calls after the redirect
export const paymentSimulator = {
  async getPayment(paymentId: string): Promise<MembershipPayment> {
    await delay()
    return strip(findOwn(paymentId))
  },
  // Plays the Midtrans webhook: a paid payment activates the membership server-side
  async complete(paymentId: string, outcome: 'PAID' | 'FAILED'): Promise<void> {
    const payment = findOwn(paymentId)
    if (payment.status !== 'PENDING') throw new Error('This payment has already been processed')
    if (outcome === 'PAID') await membershipService.activate(payment.tierId)
    else await delay()
    payment.status = outcome
    persist()
  },
}
