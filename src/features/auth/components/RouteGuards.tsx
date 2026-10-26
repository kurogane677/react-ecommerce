import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { ShieldAlertIcon } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import type { Role } from '@/features/auth/jwt'

// Sends anonymous users to /login, remembering where they were going (with the query, e.g. the
// order_id Midtrans adds to the payment finish URL)
export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}

// Keeps signed-in users away from the login/register pages
export function GuestOnly() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  if (isAuthenticated) return <Navigate to={from} replace />
  return <Outlet />
}

// Hides pages the backend would answer with 403 anyway (docs/specs/user-rbac.md)
export function RequireRole({ roles }: { roles: Role[] }) {
  const { hasRole } = useAuth()
  if (hasRole(...roles)) return <Outlet />
  return (
    <main className="grid min-h-[60svh] place-items-center px-4 text-center">
      <div className="grid max-w-sm justify-items-center gap-3">
        <ShieldAlertIcon className="size-8 text-muted-foreground" />
        <h1 className="text-lg font-semibold">You don't have access to this page</h1>
        <p className="text-sm text-muted-foreground">
          It requires the {roles.join(' or ')} role. Ask an administrator if you need access.
        </p>
        <Link to="/" className="text-sm font-medium underline-offset-4 hover:underline">Back to your account</Link>
      </div>
    </main>
  )
}
