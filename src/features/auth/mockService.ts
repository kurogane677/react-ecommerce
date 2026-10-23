import { currentUser, delay, issueTokens, mockDb, persist } from '@/services/mockDb'
import type { AuthService } from './service'

const normalize = (value: string) => value.trim().toLowerCase()

export const mockAuthService: AuthService = {
  async login({ email, password }) {
    await delay()
    const user = mockDb.users.find((item) => normalize(item.profile.email) === normalize(email) && !item.deleted)
    if (!user || user.password !== password) throw new Error('Invalid email or password')
    return { tokens: issueTokens(user), username: user.profile.username, email: user.profile.email }
  },
  async register({ fullName, username, email, password }) {
    await delay()
    const active = mockDb.users.filter((item) => !item.deleted)
    if (active.some((item) => normalize(item.profile.email) === normalize(email))) throw new Error('Email is already registered')
    if (active.some((item) => normalize(item.profile.username) === normalize(username))) throw new Error('Username is already taken')
    mockDb.users.push({
      profile: {
        id: crypto.randomUUID(),
        fullName: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
        avatarUrl: null,
        emailVerified: false,
        createdAt: new Date().toISOString(),
      },
      password,
      roles: ['CUSTOMER'],
      deleted: false,
    })
    persist()
  },
  async logout() {
    await delay()
  },
  async logoutAll() {
    await delay()
    currentUser()
  },
}
