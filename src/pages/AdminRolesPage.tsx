import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { CheckIcon, CircleCheckIcon, MinusIcon, SearchIcon, ShieldCheckIcon, StoreIcon, UserRoundIcon, type LucideIcon } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FormField } from '@/components/FormField'
import type { Role } from '@/features/auth/jwt'
import type { UserProfile } from '@/features/auth/types'
import { assignRoleSchema, type AssignRoleFormData } from '@/features/roles/schemas'
import { roleService } from '@/features/roles/service'
import { errorMessage } from '@/lib/errorMessage'
import { zodResolver } from '@/lib/zodResolver'
import { cn } from 'cn'

// Role descriptions and the endpoint matrix come from docs/specs/user-rbac.md
const roleOptions: { role: Role; description: string; icon: LucideIcon }[] = [
  { role: 'CUSTOMER', description: 'Browse, purchase and review products. Every new account has it.', icon: UserRoundIcon },
  { role: 'SELLER', description: 'Manage own product listings and orders.', icon: StoreIcon },
  { role: 'ADMIN', description: 'Platform-wide management, including assigning roles.', icon: ShieldCheckIcon },
]

const matrix: { endpoint: string; anonymous: boolean; customer: boolean; seller: boolean; admin: boolean }[] = [
  { endpoint: 'View categories & products', anonymous: true, customer: true, seller: true, admin: true },
  { endpoint: 'Create, edit, delete products', anonymous: false, customer: false, seller: true, admin: true },
  { endpoint: 'Create, edit, delete categories', anonymous: false, customer: false, seller: false, admin: true },
  { endpoint: 'Assign roles to users', anonymous: false, customer: false, seller: false, admin: true },
]

// Keeps the list short without paging; searching narrows it down
const VISIBLE_USERS = 20

interface Assignment {
  userId: string
  name: string
  role: Role
  at: Date
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')
}

function Allowed({ value }: { value: boolean }) {
  return value
    ? <CheckIcon className="mx-auto size-4 text-success" aria-label="Allowed" />
    : <MinusIcon className="mx-auto size-4 text-muted-foreground/60" aria-label="Not allowed" />
}

interface UserListProps {
  users: UserProfile[] | null
  error: string | null
  selectedId: string
  onSelect: (user: UserProfile) => void
  onRetry: () => void
}

function UserList({ users, error, selectedId, onSelect, onRetry }: UserListProps) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const matches = (users ?? []).filter((user) =>
    [user.fullName, user.username, user.email].some((value) => value.toLowerCase().includes(needle)),
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Users</CardTitle>
        <CardDescription>Pick a user to fill in the form.{users && ` ${users.length} ${users.length === 1 ? 'account' : 'accounts'}.`}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Search users"
            placeholder="Search name, username or email"
            className="pl-8"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        {error ? (
          <div className="grid justify-items-start gap-2">
            <p role="alert" className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={onRetry}>Retry</Button>
          </div>
        ) : !users ? (
          <div className="grid gap-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
        ) : matches.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No users match “{query.trim()}”.</p>
        ) : (
          <>
            <ul className="grid gap-1">
              {matches.slice(0, VISIBLE_USERS).map((user) => {
                const selected = user.id === selectedId
                return (
                  <li key={user.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelect(user)}
                      className={cn(
                        'flex w-full min-w-0 items-center gap-3 rounded-lg p-2 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
                        selected && 'bg-muted ring-1 ring-foreground/20',
                      )}
                    >
                      <Avatar className="size-8">
                        {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                        <AvatarFallback className="text-xs">{initials(user.fullName || user.username)}</AvatarFallback>
                      </Avatar>
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate text-sm font-medium">{user.fullName}<span className="font-normal text-muted-foreground"> · @{user.username}</span></span>
                        <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                      </span>
                      {selected && <CircleCheckIcon className="size-4 shrink-0" aria-hidden />}
                    </button>
                  </li>
                )
              })}
            </ul>
            {matches.length > VISIBLE_USERS && (
              <p className="text-xs text-muted-foreground">Showing {VISIBLE_USERS} of {matches.length}. Search to narrow it down.</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

export default function AdminRolesPage() {
  const [users, setUsers] = useState<UserProfile[] | null>(null)
  const [usersError, setUsersError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, reset, control, setValue, formState: { errors, isSubmitting } } = useForm<AssignRoleFormData>({
    resolver: zodResolver(assignRoleSchema),
    defaultValues: { userId: '', role: 'SELLER' },
  })
  const selectedRole = useWatch({ control, name: 'role' })
  const userId = useWatch({ control, name: 'userId' })
  const selectedUser = users?.find((user) => user.id === userId.trim()) ?? null

  useEffect(() => {
    let cancelled = false
    roleService
      .listUsers()
      .then((next) => !cancelled && setUsers([...next].sort((a, b) => a.fullName.localeCompare(b.fullName))))
      .catch((err) => !cancelled && setUsersError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function retryUsers() {
    setUsersError(null)
    setReloadKey((key) => key + 1)
  }

  function selectUser(user: UserProfile) {
    setValue('userId', user.id, { shouldValidate: true })
  }

  async function submit({ userId, role }: AssignRoleFormData) {
    setError(null)
    try {
      await roleService.assignRole(userId, role)
      const name = users?.find((user) => user.id === userId)?.fullName ?? userId
      setAssignments((current) => [{ userId, name, role, at: new Date() }, ...current])
      reset({ userId: '', role })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="grid gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Roles</h1>
        <p className="text-sm text-muted-foreground">Grant roles to users. A user can hold several roles at once.</p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <UserList users={users} error={usersError} selectedId={userId.trim()} onSelect={selectUser} onRetry={retryUsers} />

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Assign a role</CardTitle>
              <CardDescription>The new role applies the next time the user logs in.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-5" noValidate onSubmit={handleSubmit(submit)}>
                <div className="grid gap-1.5">
                  <FormField
                    id="role-user-id"
                    label="User ID"
                    placeholder="Pick a user or paste their ID"
                    autoComplete="off"
                    spellCheck={false}
                    className="font-mono"
                    error={errors.userId?.message}
                    {...register('userId')}
                  />
                  {selectedUser && (
                    <p className="text-sm text-muted-foreground">
                      {selectedUser.fullName} · {selectedUser.email}
                    </p>
                  )}
                </div>
                <fieldset className="grid gap-2">
                  <legend className="pb-2 text-sm font-medium">Role</legend>
                  {roleOptions.map(({ role, description, icon: Icon }) => (
                    <label
                      key={role}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-border transition-shadow has-focus-visible:ring-2 has-focus-visible:ring-ring',
                        selectedRole === role && 'ring-2 ring-foreground',
                      )}
                    >
                      <input type="radio" value={role} className="sr-only" {...register('role')} />
                      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="grid flex-1 gap-0.5">
                        <span className="text-sm font-medium">{role.charAt(0) + role.slice(1).toLowerCase()}</span>
                        <span className="text-sm text-muted-foreground">{description}</span>
                      </span>
                      {selectedRole === role && <CircleCheckIcon className="size-4 shrink-0" aria-hidden />}
                    </label>
                  ))}
                </fieldset>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-fit" disabled={isSubmitting}>
                  {isSubmitting ? 'Assigning…' : 'Assign role'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Assigned this session</CardTitle>
              <CardDescription>Roles you granted since opening this page.</CardDescription>
            </CardHeader>
            <CardContent>
              {assignments.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing assigned yet.</p>
              ) : (
                <ul className="grid gap-3" aria-live="polite">
                  {assignments.map(({ userId, name, role, at }) => (
                    <li key={`${userId}-${role}-${at.getTime()}`} className="grid gap-0.5">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                        <CircleCheckIcon className="size-4 text-success" aria-hidden /> {role}
                        <span className="font-normal">→ {name}</span>
                        <span className="font-normal text-muted-foreground">· {at.toLocaleTimeString(undefined, { timeStyle: 'short' })}</span>
                      </p>
                      <p className="font-mono text-xs break-all text-muted-foreground">{userId}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>What each role can do</CardTitle>
          <CardDescription>Enforced by the backend; the dashboard hides pages a role can't use.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead className="text-center">Guest</TableHead>
                <TableHead className="text-center">Customer</TableHead>
                <TableHead className="text-center">Seller</TableHead>
                <TableHead className="text-center">Admin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {matrix.map((row) => (
                <TableRow key={row.endpoint}>
                  <TableCell className="font-medium">{row.endpoint}</TableCell>
                  <TableCell><Allowed value={row.anonymous} /></TableCell>
                  <TableCell><Allowed value={row.customer} /></TableCell>
                  <TableCell><Allowed value={row.seller} /></TableCell>
                  <TableCell><Allowed value={row.admin} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  )
}
