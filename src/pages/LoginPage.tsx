import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/AuthContext'
import { AuthLayout } from '@/features/auth/components/AuthLayout'
import { loginSchema, type LoginFormData } from '@/features/auth/schemas'
import { errorMessage } from '@/lib/errorMessage'
import { zodResolver } from '@/lib/zodResolver'
import { MOCK_API_ENABLED } from '@/services/api'
import { DEMO_CREDENTIALS } from '@/services/mockDb'

export default function LoginPage() {
  const { login } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: MOCK_API_ENABLED ? DEMO_CREDENTIALS : { email: '', password: '' },
  })
  const { errors, isSubmitting } = formState

  // GuestOnly redirects once isAuthenticated flips, so no navigate() here
  async function submit(data: LoginFormData) {
    setError(null)
    try {
      await login(data)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <AuthLayout
      title="Log in"
      description="Welcome back. Enter your email and password."
      footer={<p>No account yet? <Link to="/register" className="font-medium text-foreground underline-offset-4 hover:underline">Register</Link></p>}
    >
      <form className="grid gap-4" noValidate onSubmit={handleSubmit(submit)}>
        {MOCK_API_ENABLED && (
          <p className="rounded-lg bg-muted px-3 py-2 text-muted-foreground">
            Demo mode: dummy account <span className="font-medium text-foreground">{DEMO_CREDENTIALS.email}</span> /{' '}
            <span className="font-medium text-foreground">{DEMO_CREDENTIALS.password}</span>
          </p>
        )}
        <FormField id="login-email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <FormField id="login-password" label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? 'Logging in…' : 'Log in'}</Button>
      </form>
    </AuthLayout>
  )
}
