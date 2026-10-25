import { isAxiosError } from 'axios'
import type { Role } from '@/features/auth/jwt'
import type { UserProfile } from '@/features/auth/types'
import { api, MOCK_API_ENABLED, unwrap } from '@/services/api'
import { mockRoleService } from './mockService'

const apiRoleService = {
  // AdminOnly (docs/specs/user-membership-and-user-lists.md). The response is the profile shape,
  // not the firstName/lastName/roles shape the spec describes, and carries no roles.
  async listUsers(): Promise<UserProfile[]> {
    return unwrap<UserProfile[]>(await api.get('/user/current/all'))
  },
  // AdminOnly (docs/specs/user-rbac.md); assigning a role the user already has is a no-op
  async assignRole(userId: string, role: Role): Promise<void> {
    try {
      await api.post(`/user/roles/users/${userId}`, null, { params: { role } })
    } catch (error) {
      // The role comes from a fixed list, so a 404 means the user doesn't exist
      if (isAxiosError(error) && error.response?.status === 404) throw new Error('No user found with this ID', { cause: error })
      throw error
    }
  },
}

export type RoleService = typeof apiRoleService

export const roleService: RoleService = MOCK_API_ENABLED ? mockRoleService : apiRoleService
