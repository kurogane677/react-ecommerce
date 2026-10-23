import { currentUser, delay, mockDb, persist } from '@/services/mockDb'
import type { DashboardService } from './service'
import type { Address, AddressPayload } from './types'

const normalize = (value: string) => value.trim().toLowerCase()

function toAddress(id: string, userId: string, payload: AddressPayload): Address & { userId: string } {
  return {
    id,
    userId,
    label: payload.label.trim() || null,
    line1: payload.line1.trim(),
    line2: payload.line2.trim() || null,
    city: payload.city.trim(),
    state: payload.state.trim() || null,
    postalCode: payload.postalCode.trim() || null,
    country: payload.country.trim(),
    isDefault: payload.isDefault,
  }
}

function strip(stored: Address & { userId: string }): Address {
  const address: Address & { userId?: string } = { ...stored }
  delete address.userId
  return address
}

function ownAddresses(userId: string) {
  return mockDb.addresses.filter((address) => address.userId === userId)
}

// Only one address may be the default per user, mirroring the backend
function save(address: Address & { userId: string }) {
  mockDb.addresses = mockDb.addresses
    .filter((item) => item.id !== address.id)
    .map((item) => (address.isDefault && item.userId === address.userId ? { ...item, isDefault: false } : item))
  mockDb.addresses.push(address)
  persist()
}

export const mockDashboardService: DashboardService = {
  async getProfile() {
    await delay()
    return { ...currentUser().profile }
  },
  async updateProfile(payload) {
    await delay()
    const user = currentUser()
    const others = mockDb.users.filter((item) => item !== user && !item.deleted)
    if (others.some((item) => normalize(item.profile.email) === normalize(payload.email))) throw new Error('Email is already registered')
    if (others.some((item) => normalize(item.profile.username) === normalize(payload.username))) throw new Error('Username is already taken')
    user.profile = { ...user.profile, ...payload }
    persist()
    return { ...user.profile }
  },
  async changePassword({ currentPassword, newPassword }) {
    await delay()
    const user = currentUser()
    if (user.password !== currentPassword) throw new Error('Current password is incorrect')
    user.password = newPassword
    persist()
  },
  async deleteAccount() {
    await delay()
    currentUser().deleted = true
    persist()
  },
  async getAddresses() {
    await delay()
    return ownAddresses(currentUser().profile.id).map(strip)
  },
  async createAddress(payload) {
    await delay()
    const address = toAddress(crypto.randomUUID(), currentUser().profile.id, payload)
    save(address)
    return strip(address)
  },
  async updateAddress(id, payload) {
    await delay()
    const userId = currentUser().profile.id
    if (!ownAddresses(userId).some((address) => address.id === id)) throw new Error('Address not found')
    const address = toAddress(id, userId, payload)
    save(address)
    return strip(address)
  },
  async deleteAddress(id) {
    await delay()
    const userId = currentUser().profile.id
    mockDb.addresses = mockDb.addresses.filter((address) => !(address.id === id && address.userId === userId))
    persist()
  },
}
