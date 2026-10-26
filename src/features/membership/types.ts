// Mirrors MembershipResponse in docs/specs/user-membership.md
export type MembershipStatus = 'ACTIVE' | 'EXPIRED' | 'SUSPENDED'

export interface Membership {
  id: string
  tierName: string
  rank: number
  status: MembershipStatus
  startedAt: string
  expiresAt: string | null
  benefitsJson: string | null
}

// GET /user/membership/tiers (docs/specs/user-membership-and-user-lists.md); prices are in IDR
export interface MembershipTier {
  id: string
  name: string
  description: string | null
  rank: number
  monthlyPrice: number
  benefitsJson: string | null
  isActive: boolean
}

// The backend only writes CANCELLED today; its doc also names EXPIRED for expired payments
export type MembershipPaymentStatus = 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED'

// MembershipPaymentResponse from POST /user/membership/pay (docs/specs/membership-payment.md)
export interface MembershipPayment {
  paymentId: string
  tierId: string
  tierName: string
  amount: number
  status: MembershipPaymentStatus
  snapToken: string
  redirectUrl: string | null
  createdAt: string
}

// Benefits are free-form JSON on the backend; only discountPercent is defined so far
export function discountPercent(benefitsJson: string | null) {
  try {
    const value = (JSON.parse(benefitsJson ?? '{}') as { discountPercent?: unknown }).discountPercent
    return typeof value === 'number' ? value : 0
  } catch {
    return 0
  }
}

// An active membership blocks activating a tier of equal or lower rank (no downgrades)
export function canActivate(current: Membership | null, tier: MembershipTier) {
  return !current || current.status !== 'ACTIVE' || tier.rank > current.rank
}

export const requiresPayment = (tier: MembershipTier) => tier.monthlyPrice > 0

// Paying for the active tier again extends it by a month from its current end date
// (POST /user/membership/recurring). Free tiers can't be renewed: they don't go through payment.
export function canRenew(current: Membership | null, tier: MembershipTier) {
  return current?.status === 'ACTIVE' && current.rank === tier.rank && requiresPayment(tier)
}

export const titleCase = (name: string) => name.charAt(0) + name.slice(1).toLowerCase()
