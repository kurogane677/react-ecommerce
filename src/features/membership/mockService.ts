import { currentUser, delay, mockDb, persist } from '@/services/mockDb'
import type { MembershipService } from './service'
import type { Membership } from './types'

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
  // Tiers only come from the backend (no dummy list), and GET /user/membership/tiers needs a real
  // session. A mock token would get a 401 and end the session, so the mock offers no plans.
  async getTiers() {
    await delay()
    currentUser()
    return []
  },
  // Unreachable from the UI without tiers; kept so the service shape matches the backend
  async activate() {
    await delay()
    currentUser()
    throw new Error('Membership plans are only available with the real backend (VITE_USE_MOCK_API=false)')
  },
  async suspend() {
    await delay()
    const membership = current(currentUser().profile.id)
    if (!membership) throw new Error('Membership not found')
    membership.status = 'SUSPENDED'
    persist()
  },
}
