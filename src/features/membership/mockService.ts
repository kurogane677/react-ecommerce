import { currentUser, delay, mockDb, persist } from '@/services/mockDb'
import type { MembershipService } from './service'
import { canActivate, MEMBERSHIP_TIERS, type Membership } from './types'

// The latest membership of the user, expired lazily on read like the backend does
function current(userId: string) {
  const latest = mockDb.memberships
    .filter((membership) => membership.userId === userId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]
  if (latest?.status === 'ACTIVE' && latest.expiresAt && Date.parse(latest.expiresAt) <= Date.now()) {
    latest.status = 'EXPIRED'
    persist()
  }
  return latest
}

function strip(stored: Membership & { userId: string }): Membership {
  const membership: Membership & { userId?: string } = { ...stored }
  delete membership.userId
  return membership
}

export const mockMembershipService: MembershipService = {
  async getMembership() {
    await delay()
    const membership = current(currentUser().profile.id)
    return membership ? strip(membership) : null
  },
  async activate(tierId) {
    await delay()
    const userId = currentUser().profile.id
    const tier = MEMBERSHIP_TIERS.find((item) => item.id === tierId)
    if (!tier) throw new Error('Membership tier not found')
    const existing = current(userId)
    if (existing && !canActivate(existing, tier)) throw new Error('Current membership is equal or higher')
    if (existing) existing.status = 'EXPIRED'
    const startedAt = new Date()
    const expiresAt = new Date(startedAt)
    expiresAt.setMonth(expiresAt.getMonth() + 1)
    const membership = {
      id: crypto.randomUUID(),
      userId,
      tierName: tier.name,
      rank: tier.rank,
      status: 'ACTIVE' as const,
      startedAt: startedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      benefitsJson: tier.benefitsJson,
    }
    mockDb.memberships.push(membership)
    persist()
    return strip(membership)
  },
  async suspend() {
    await delay()
    const membership = current(currentUser().profile.id)
    if (!membership) throw new Error('Membership not found')
    membership.status = 'SUSPENDED'
    persist()
  },
}
