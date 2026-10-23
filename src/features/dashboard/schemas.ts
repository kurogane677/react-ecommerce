import { z } from 'zod'
import { emailField, fullNameField, passwordField, usernameField } from '@/features/auth/schemas'

export const profileSchema = z.object({
  fullName: fullNameField,
  username: usernameField,
  email: emailField,
})

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>
