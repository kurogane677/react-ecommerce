import { Suspense, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { ChartColumnIcon, FolderTreeIcon, LogOutIcon, MenuIcon, PackageIcon, ReceiptTextIcon, ShieldCheckIcon, ShoppingBagIcon, StoreIcon, UserRoundIcon, XIcon, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageErrorBoundary } from './PageErrorBoundary'
import { PageSkeleton } from './PageSkeleton'
import { useAuth } from '@/features/auth/AuthContext'
import type { Role } from '@/features/auth/jwt'
import { cn } from 'cn'

const navItems: { to: string; label: string; icon: LucideIcon; roles?: Role[] }[] = [
  { to: '/admin/catalog', label: 'Catalog', icon: PackageIcon, roles: ['SELLER', 'ADMIN'] },
  { to: '/admin/categories', label: 'Categories', icon: FolderTreeIcon, roles: ['ADMIN'] },
  { to: '/admin/orders', label: 'Orders', icon: ReceiptTextIcon, roles: ['ADMIN'] },
  { to: '/admin/reports', label: 'Reports', icon: ChartColumnIcon, roles: ['ADMIN'] },
  { to: '/admin/roles', label: 'Roles', icon: ShieldCheckIcon, roles: ['ADMIN'] },
  { to: '/', label: 'Account', icon: UserRoundIcon },
  { to: '/orders', label: 'My orders', icon: ShoppingBagIcon },
  { to: '/catalog', label: 'View storefront', icon: StoreIcon },
]

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-8 place-items-center rounded-lg bg-white/10 text-white">
        <StoreIcon className="size-4" />
      </div>
      <span className="font-semibold tracking-tight text-white">Commerce Admin</span>
    </div>
  )
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { logout, user, hasRole } = useAuth()
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="hidden px-2 pt-1 lg:block"><Brand /></div>
      <nav aria-label="Main" className="grid gap-1">
        <p className="px-2 pb-1 text-xs font-medium tracking-wide text-sidebar-foreground/60 uppercase">Manage</p>
        {navItems.filter((item) => !item.roles || hasRole(...item.roles)).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn('size-4', isActive && 'text-sidebar-primary')} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto grid gap-3 border-t border-sidebar-border pt-4">
        {user && (
          <div className="grid gap-0.5 px-2.5">
            <p className="truncate text-sm font-medium text-white">{user.fullName || user.username}</p>
            <p className="truncate text-xs text-sidebar-foreground">{user.email}</p>
            <p className="pt-1 text-[0.7rem] tracking-wide text-sidebar-foreground/70 uppercase">{user.roles.join(' · ')}</p>
          </div>
        )}
        <button
          type="button"
          onClick={() => void logout()}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        >
          <LogOutIcon className="size-4" /> Log out
        </button>
      </div>
    </div>
  )
}

export function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="sticky top-0 hidden h-svh bg-sidebar lg:block">
        <SidebarNav />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-sidebar px-4 lg:hidden">
        <Brand />
        <Button
          variant="ghost"
          size="icon"
          className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-white"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <XIcon /> : <MenuIcon />}
        </Button>
      </header>
      {menuOpen && (
        <div className="fixed inset-x-0 top-14 bottom-0 z-20 bg-sidebar lg:hidden">
          <SidebarNav onNavigate={() => setMenuOpen(false)} />
        </div>
      )}

      <div className="min-w-0">
        <PageErrorBoundary>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </PageErrorBoundary>
      </div>
    </div>
  )
}
