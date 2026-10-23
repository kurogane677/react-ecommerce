import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { FormField } from '@/components/FormField'
import { changePasswordSchema, type ChangePasswordFormData } from '@/features/dashboard/schemas'
import type { ChangePasswordPayload } from '@/features/dashboard/types'
import { zodResolver } from '@/lib/zodResolver'

interface Props {
  busy?: boolean
  onChangePassword: (payload: ChangePasswordPayload) => Promise<boolean>
  onLogoutAll: () => Promise<boolean>
  onDeleteAccount: () => Promise<boolean>
}

const emptyForm: ChangePasswordFormData = { currentPassword: '', newPassword: '', confirmPassword: '' }

export function SecurityCard({ busy, onChangePassword, onLogoutAll, onDeleteAccount }: Props) {
  const [passwordChanged, setPasswordChanged] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: emptyForm,
  })

  async function submit({ currentPassword, newPassword, confirmPassword }: ChangePasswordFormData) {
    setPasswordChanged(false)
    if (await onChangePassword({ currentPassword, newPassword, confirmPassword })) {
      reset()
      setPasswordChanged(true)
    }
  }

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>Enter your current password to set a new one.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid max-w-sm gap-3" noValidate onSubmit={handleSubmit(submit)}>
            <FormField id="current-password" label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
            <FormField id="new-password" label="New password" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
            <FormField id="confirm-password" label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
            {passwordChanged && <p role="status" className="text-sm text-muted-foreground">Password updated.</p>}
            <Button type="submit" className="w-fit" disabled={busy}>Update password</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sessions</CardTitle>
          <CardDescription>Sign out on every device, including this one.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" disabled={busy} onClick={() => void onLogoutAll()}>Log out of all sessions</Button>
        </CardContent>
      </Card>

      <Card className="ring-destructive/30">
        <CardHeader>
          <CardTitle className="text-destructive">Delete account</CardTitle>
          <CardDescription>
            Your account is deactivated and you can no longer log in. Order history is kept.
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="destructive" />}>Delete my account</AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>You will be logged out and won't be able to log in with this account again.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive" disabled={busy} onClick={() => void onDeleteAccount()}>
                  Delete account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  )
}
