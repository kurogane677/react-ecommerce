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

const optionalText = z.string().trim()
const requiredText = (label: string) => z.string().trim().min(1, `${label} is required`)

// Required fields per docs/specs/user-addresses.md; the backend trims as well
export const addressSchema = z.object({
  label: optionalText,
  line1: requiredText('Address line 1'),
  line2: optionalText,
  city: requiredText('City'),
  state: optionalText,
  postalCode: optionalText,
  country: requiredText('Country'),
  isDefault: z.boolean(),
})
