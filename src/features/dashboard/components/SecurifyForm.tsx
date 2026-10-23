import { useForm } from 'react-hook-form'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { changePasswordSchema } from '@/features/dashboard/schemas'
import type { ChangePasswordPayload } from '@/features/dashboard/types'
import { zodResolver } from '@/lib/zodResolver'

interface Props {
  password?: ChangePasswordPayload | null
  busy?: boolean
  onSubmit: (payload: ChangePasswordPayload) => void
}

const emptyPassword: ChangePasswordPayload = { currentPassword: '', newPassword: '', confirmPassword: '' }

// Values come from defaultValues only: calling reset() after mount desyncs the Base UI inputs from
// the form state, which made Save send empty fields. AddressList remounts this form per address.
export function SecurityForm({ password, busy, onSubmit }: Props) {
  const { register, handleSubmit, formState: { errors } } = useForm<ChangePasswordPayload>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: password ? password : emptyPassword,
  })

  return (
    <form className="grid max-w-sm gap-3" noValidate onSubmit={handleSubmit((data) => onSubmit(data))}>
      <FormField id="current-password" label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
      <FormField id="new-password" label="New password" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
      <FormField id="confirm-password" label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
      <Button type="submit" className="w-fit" disabled={busy}>Update password</Button>
    </form>
  )
}
