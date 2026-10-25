import { currentUser, delay, mockDb, persist } from '@/services/mockDb'
import type { RoleService } from './service'

function requireAdmin() {
  if (!currentUser().roles.includes('ADMIN')) throw new Error("You don't have permission to do that")
}

export const mockRoleService: RoleService = {
  async listUsers() {
    await delay()
    requireAdmin()
    return mockDb.users.filter((user) => !user.deleted).map((user) => ({ ...user.profile }))
  },
  async assignRole(userId, role) {
    await delay()
    requireAdmin()
    const user = mockDb.users.find((item) => item.profile.id === userId && !item.deleted)
    if (!user) throw new Error('No user found with this ID')
    if (!user.roles.includes(role)) user.roles.push(role)
    persist()
  },
}
