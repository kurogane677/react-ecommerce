import { currentUser, delay, mockDb, persist } from '@/services/mockDb'
import type { RoleService } from './service'

export const mockRoleService: RoleService = {
  async assignRole(userId, role) {
    await delay()
    if (!currentUser().roles.includes('ADMIN')) throw new Error("You don't have permission to do that")
    const user = mockDb.users.find((item) => item.profile.id === userId && !item.deleted)
    if (!user) throw new Error('No user found with this ID')
    if (!user.roles.includes(role)) user.roles.push(role)
    persist()
  },
}
