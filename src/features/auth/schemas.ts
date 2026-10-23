import { z } from 'zod'

// Limits mirror docs/specs/user-profile.md
export const fullNameField = z.string().trim().min(2, 'Full name must be at least 2 characters').max(200, 'Full name must be at most 200 characters')
export const usernameField = z.string().trim().min(3, 'Username must be at least 3 characters').max(15, 'Username must be at most 15 characters')
export const emailField = z.string().trim().min(1, 'Email is required').max(150, 'Email must be at most 150 characters').email('Invalid email address')
export const passwordField = z.string().min(8, 'Password must be at least 8 characters')

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export type LoginFormData = z.infer<typeof loginSchema>

export const registerSchema = z.object({
  fullName: fullNameField,
  username: usernameField,
  email: emailField,
  password: passwordField,
})

export type RegisterFormData = z.infer<typeof registerSchema>
