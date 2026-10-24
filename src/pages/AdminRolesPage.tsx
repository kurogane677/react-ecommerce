import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { CheckIcon, CircleCheckIcon, MinusIcon, ShieldCheckIcon, StoreIcon, UserRoundIcon, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FormField } from '@/components/FormField'
import type { Role } from '@/features/auth/jwt'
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

interface Assignment {
  userId: string
  role: Role
  at: Date
}

function Allowed({ value }: { value: boolean }) {
  return value
    ? <CheckIcon className="mx-auto size-4 text-success" aria-label="Allowed" />
    : <MinusIcon className="mx-auto size-4 text-muted-foreground/60" aria-label="Not allowed" />
}

export default function AdminRolesPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, reset, control, formState: { errors, isSubmitting } } = useForm<AssignRoleFormData>({
    resolver: zodResolver(assignRoleSchema),
    defaultValues: { userId: '', role: 'SELLER' },
  })
  const selectedRole = useWatch({ control, name: 'role' })

  async function submit({ userId, role }: AssignRoleFormData) {
    setError(null)
    try {
      await roleService.assignRole(userId, role)
      setAssignments((current) => [{ userId, role, at: new Date() }, ...current])
      reset({ userId: '', role })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="grid gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Roles</h1>
        <p className="text-sm text-muted-foreground">Grant roles to users. A user can hold several roles at once.</p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Assign a role</CardTitle>
            <CardDescription>
              Users can find their ID on the Profile tab of their account. The new role applies the next time they log in.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-5" noValidate onSubmit={handleSubmit(submit)}>
              <FormField
                id="role-user-id"
                label="User ID"
                placeholder="3f2504e0-4f89-11d3-9a0c-0305e82c3301"
                autoComplete="off"
                spellCheck={false}
                className="font-mono"
                error={errors.userId?.message}
                {...register('userId')}
              />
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
                {assignments.map(({ userId, role, at }) => (
                  <li key={`${userId}-${role}-${at.getTime()}`} className="grid gap-0.5">
                    <p className="flex items-center gap-1.5 text-sm font-medium">
                      <CircleCheckIcon className="size-4 text-success" aria-hidden /> {role}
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
