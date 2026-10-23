import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/AuthContext'
import { AuthLayout } from '@/features/auth/components/AuthLayout'
import { registerSchema, type RegisterFormData } from '@/features/auth/schemas'
import { errorMessage } from '@/lib/errorMessage'
import { zodResolver } from '@/lib/zodResolver'

export default function RegisterPage() {
  const { register: registerAccount } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', username: '', email: '', password: '' },
  })
  const { errors, isSubmitting } = formState

  async function submit(data: RegisterFormData) {
    setError(null)
    try {
      await registerAccount(data)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <AuthLayout
      title="Create an account"
      description="Register to start shopping."
      footer={<p>Already have an account? <Link to="/login" className="font-medium text-foreground underline-offset-4 hover:underline">Log in</Link></p>}
    >
      <form className="grid gap-4" noValidate onSubmit={handleSubmit(submit)}>
        <FormField id="register-full-name" label="Full name" autoComplete="name" error={errors.fullName?.message} {...register('fullName')} />
        <FormField id="register-username" label="Username" autoComplete="username" error={errors.username?.message} {...register('username')} />
        <FormField id="register-email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <FormField id="register-password" label="Password" type="password" autoComplete="new-password" error={errors.password?.message} {...register('password')} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? 'Creating account…' : 'Create account'}</Button>
      </form>
    </AuthLayout>
  )
}
