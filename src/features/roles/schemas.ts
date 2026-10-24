import { z } from 'zod'
import { ROLES } from '@/features/auth/jwt'

// The backend route only matches GUIDs (users/{userId:guid})
export const assignRoleSchema = z.object({
  userId: z.string().trim().min(1, 'User ID is required').pipe(z.guid('Enter a valid user ID, e.g. 3f2504e0-4f89-11d3-9a0c-0305e82c3301')),
  role: z.enum(ROLES),
})

export type AssignRoleFormData = z.infer<typeof assignRoleSchema>
