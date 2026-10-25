import { seedProducts, upgradeProducts } from '@/features/catalog/mockSeed'
import type { Product } from '@/features/catalog/types'
import type { Address } from '@/features/dashboard/types'
import type { Membership, MembershipPayment } from '@/features/membership/types'
import { decodeAccessToken, encodeMockAccessToken, type Role } from '@/features/auth/jwt'
import type { UserProfile } from '@/features/auth/types'
import { handleUnauthorized } from './api'
import { tokenStorage, type AuthTokens } from './tokenStorage'

// Dummy backend used while VITE_USE_MOCK_API is not 'false'. Persisted to
// localStorage so a mock login survives reloads; clear the key to reset.

interface MockUser {
  profile: UserProfile
  password: string
  roles: Role[]
  deleted: boolean
}

interface MockData {
  users: MockUser[]
  addresses: (Address & { userId: string })[]
  products: Product[]
  memberships: (Membership & { userId: string })[]
  membershipPayments: (MembershipPayment & { userId: string })[]
}

const KEY = 'mock-db'
// A GUID like the backend's, so it passes the role form's validation
const SEED_USER_ID = 'b7d1c2e4-5a6f-4c3b-9d8e-0f1a2b3c4d5e'

export const DEMO_CREDENTIALS = { email: 'budi.santoso@example.com', password: 'Password123!' }

function seed(): MockData {
  return {
    users: [
      {
        profile: {
          id: SEED_USER_ID,
          fullName: 'Budi Santoso',
          username: 'budisantoso',
          email: DEMO_CREDENTIALS.email,
          avatarUrl: null,
          emailVerified: true,
          createdAt: '2025-03-14T08:30:00.000Z',
        },
        password: DEMO_CREDENTIALS.password,
        // Admin too, so the demo account can open the admin catalog
        roles: ['CUSTOMER', 'ADMIN'],
        deleted: false,
      },
    ],
    addresses: [
      {
        id: 'address-1',
        userId: SEED_USER_ID,
        label: 'Rumah',
        line1: 'Jl. Merdeka No. 10',
        line2: 'RT 03 / RW 05',
        city: 'Bandung',
        state: 'Jawa Barat',
        postalCode: '40111',
        country: 'Indonesia',
        isDefault: true,
      },
      {
        id: 'address-2',
        userId: SEED_USER_ID,
        label: 'Kantor',
        line1: 'Jl. Jend. Sudirman Kav. 52-53',
        line2: 'Gedung Sentral Lt. 8',
        city: 'Jakarta Selatan',
        state: 'DKI Jakarta',
        postalCode: '12190',
        country: 'Indonesia',
        isDefault: false,
      },
    ],
    products: seedProducts(),
    memberships: [
      {
        id: 'membership-1',
        userId: SEED_USER_ID,
        tierName: 'GOLD',
        rank: 2,
        status: 'ACTIVE',
        startedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
        benefitsJson: '{"discountPercent":5}',
      },
    ],
    membershipPayments: [],
  }
}

// 'user-1' is the seed user's ID in data saved before it became a GUID
const defaultRoles = (userId: string): Role[] => ([SEED_USER_ID, 'user-1'].includes(userId) ? ['CUSTOMER', 'ADMIN'] : ['CUSTOMER'])

function load(): MockData {
  try {
    const raw = localStorage.getItem(KEY)
    // Spread over the seed so data saved before a collection existed still gets it
    if (raw) {
      const stored = JSON.parse(raw) as Partial<MockData>
      return {
        ...seed(),
        ...stored,
        ...(stored.users && { users: stored.users.map((user) => ({ ...user, roles: user.roles ?? defaultRoles(user.profile.id) })) }),
        ...(stored.products && { products: upgradeProducts(stored.products) }),
      }
    }
  } catch {
    // Fall back to the seed data
  }
  return seed()
}

export const mockDb: MockData = load()

export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(mockDb))
  } catch {
    // Data then only lasts until reload
  }
}

export const delay = () => new Promise((resolve) => setTimeout(resolve, 400))

// Mock access tokens carry the same claims as the backend's JWT. They live as long as the
// refresh token because the mock has no /auth/refresh to call.
export function issueTokens(user: MockUser): AuthTokens {
  const expiresAt = new Date(Date.now() + 30 * 86_400_000)
  const { id, username, email, fullName } = user.profile
  return {
    accessToken: encodeMockAccessToken({ id, username, email, fullName, roles: user.roles }, expiresAt),
    refreshToken: `mock-refresh.${id}.${Date.now()}`,
    accessTokenExpiresAt: expiresAt.toISOString(),
    refreshTokenExpiresAt: expiresAt.toISOString(),
  }
}

// Resolves the signed-in user from the stored token, like the backend does from the JWT `sub`
export function currentUser(): MockUser {
  const userId = decodeAccessToken(tokenStorage.get()?.accessToken ?? '')?.id
  const user = mockDb.users.find((item) => item.profile.id === userId && !item.deleted)
  if (!user) {
    handleUnauthorized()
    throw new Error('Your session has ended. Please log in again.')
  }
  return user
}
