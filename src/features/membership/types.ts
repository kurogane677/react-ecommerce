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

export interface MembershipTier {
  id: string
  name: string
  description: string
  rank: number
  monthlyPrice: number
  benefitsJson: string
}

// The backend has no tier listing endpoint yet, so these are its seeded tiers and their stable
// UUIDs (MembershipTierConfiguration). Keep in sync until a GET /tiers endpoint exists.
export const MEMBERSHIP_TIERS: MembershipTier[] = [
  { id: 'f1c8a1a1-1a11-4a11-8a11-111111111111', name: 'SILVER', description: 'Entry membership', rank: 1, monthlyPrice: 0, benefitsJson: '{"discountPercent":0}' },
  { id: 'f2c8a2a2-2a22-4a22-8a22-222222222222', name: 'GOLD', description: 'Gold membership', rank: 2, monthlyPrice: 9.99, benefitsJson: '{"discountPercent":5}' },
  { id: 'f3c8a3a3-3a33-4a33-8a33-333333333333', name: 'PLATINUM', description: 'Premium membership', rank: 3, monthlyPrice: 19.99, benefitsJson: '{"discountPercent":10}' },
]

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
