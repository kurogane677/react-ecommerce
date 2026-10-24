import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { CheckIcon, CopyIcon, PencilIcon } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { FormField } from '@/components/FormField'
import { profileSchema, type ProfileFormData } from '@/features/dashboard/schemas'
import type { DashboardProfile, ProfileUpdatePayload } from '@/features/dashboard/types'
import { zodResolver } from '@/lib/zodResolver'

interface Props {
  profile: DashboardProfile
  busy?: boolean
  onSave: (payload: ProfileUpdatePayload) => Promise<boolean>
}

function getInitials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')
}

// Admins need the ID to assign roles (POST /user/roles/users/{id})
function CopyableId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked; the ID stays selectable
    }
  }
  return (
    <dd className="flex min-w-0 items-center gap-1">
      <span className="truncate font-mono text-sm select-all" title={id}>{id}</span>
      <Button variant="ghost" size="icon-sm" aria-label={copied ? 'User ID copied' : 'Copy user ID'} onClick={() => void copy()}>
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </dd>
  )
}

export function ProfileCard({ profile, busy, onSave }: Props) {
  const [editing, setEditing] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    values: { fullName: profile.fullName, username: profile.username, email: profile.email, avatarUrl: profile.avatarUrl ?? '' },
  })

  async function submit({ avatarUrl, ...data }: ProfileFormData) {
    if (await onSave({ ...data, avatarUrl: avatarUrl || null })) setEditing(false)
  }

  function cancel() {
    reset()
    setEditing(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Your personal account information.</CardDescription>
        {!editing && (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <PencilIcon data-icon="inline-start" /> Edit
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="size-14">
            {profile.avatarUrl && <AvatarImage src={profile.avatarUrl} alt={profile.fullName} />}
            <AvatarFallback>{getInitials(profile.fullName)}</AvatarFallback>
          </Avatar>
          <div className="grid gap-1">
            <p className="font-medium">{profile.fullName}</p>
            <p className="text-muted-foreground">@{profile.username}</p>
          </div>
        </div>
        <Separator />
        {editing ? (
          <form className="grid gap-3" noValidate onSubmit={handleSubmit(submit)}>
            <FormField id="profile-full-name" label="Full name" autoComplete="name" error={errors.fullName?.message} {...register('fullName')} />
            <FormField id="profile-username" label="Username" autoComplete="username" error={errors.username?.message} {...register('username')} />
            <FormField id="profile-email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
            <FormField id="profile-avatar" label="Avatar URL (optional)" type="url" inputMode="url" placeholder="https://" error={errors.avatarUrl?.message} {...register('avatarUrl')} />
            <div className="flex gap-2">
              <Button disabled={busy} type="submit">Save</Button>
              <Button type="button" variant="outline" onClick={cancel}>Cancel</Button>
            </div>
          </form>
        ) : (
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="flex flex-wrap items-center gap-2">
                {profile.email}
                <Badge variant={profile.emailVerified ? 'secondary' : 'destructive'}>
                  {profile.emailVerified ? 'Verified' : 'Unverified'}
                </Badge>
              </dd>
            </div>
            <div className="grid gap-1">
              <dt className="text-muted-foreground">Member since</dt>
              <dd>{new Date(profile.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}</dd>
            </div>
            <div className="grid min-w-0 gap-1 sm:col-span-2">
              <dt className="text-muted-foreground">User ID</dt>
              <CopyableId id={profile.id} />
            </div>
          </dl>
        )}
      </CardContent>
    </Card>
  )
}
