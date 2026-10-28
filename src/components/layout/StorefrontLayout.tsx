import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { LogOutIcon, MenuIcon, ShoppingBagIcon, UserRoundIcon } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useAuth } from '@/features/auth/AuthContext'
import { useCart } from '@/features/cart/CartContext'
import { cn } from 'cn'
import { PageErrorBoundary } from './PageErrorBoundary'
import { PageSkeleton } from './PageSkeleton'

function Wordmark({ className }: { className?: string }) {
  return (
    <Link to="/catalog" className={cn('text-sm font-semibold tracking-[0.22em] uppercase', className)}>
      Commerce
    </Link>
  )
}

function useStoreLinks() {
  const { isAuthenticated, hasRole } = useAuth()
  return [
    { to: '/catalog', label: 'Shop' },
    ...(isAuthenticated ? [{ to: '/orders', label: 'Orders' }] : []),
    ...(isAuthenticated && hasRole('SELLER', 'ADMIN') ? [{ to: '/admin/catalog', label: 'Admin' }] : []),
  ]
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'relative py-1 text-sm transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-foreground after:transition-opacity',
    isActive ? 'text-foreground after:opacity-100' : 'text-muted-foreground after:opacity-0 hover:text-foreground',
  )

function CartButton() {
  const { cart } = useCart()
  const count = cart?.totalQuantity ?? 0
  return (
    <NavLink
      to="/cart"
      aria-label={count > 0 ? `Cart, ${count} ${count === 1 ? 'item' : 'items'}` : 'Cart'}
      className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'relative size-10')}
    >
      <ShoppingBagIcon className="size-5" aria-hidden />
      {count > 0 && (
        <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.625rem] font-semibold text-primary-foreground tabular-nums">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </NavLink>
  )
}

function AccountMenu() {
  const { isAuthenticated, user, logout, hasRole } = useAuth()
  const navigate = useNavigate()
  if (!isAuthenticated) {
    return (
      <Link to="/login" className={cn(buttonVariants({ variant: 'outline' }), 'hidden h-9 sm:inline-flex')}>
        Sign in
      </Link>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="hidden size-10 sm:inline-flex" aria-label="Account menu" />}>
        <UserRoundIcon className="size-5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="grid gap-0.5">
            <span className="truncate font-medium text-foreground">{user?.fullName || user?.username}</span>
            <span className="truncate text-xs font-normal text-muted-foreground">{user?.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate('/')}>Account</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/orders')}>Orders</DropdownMenuItem>
        {hasRole('SELLER', 'ADMIN') && <DropdownMenuItem onClick={() => navigate('/admin/catalog')}>Admin</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void logout()}>
          <LogOutIcon aria-hidden /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MobileMenu() {
  const [open, setOpen] = useState(false)
  const { isAuthenticated, logout } = useAuth()
  const links = [...useStoreLinks(), isAuthenticated ? { to: '/', label: 'Account' } : { to: '/login', label: 'Sign in' }]
  return (
    <>
      <Button variant="ghost" size="icon" className="size-10 sm:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
        <MenuIcon className="size-5" aria-hidden />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72">
          <SheetHeader>
            <SheetTitle className="text-sm font-semibold tracking-[0.22em] uppercase">Commerce</SheetTitle>
          </SheetHeader>
          <nav aria-label="Store" className="grid px-4">
            {links.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn('border-b py-3.5 text-base transition-colors', isActive ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground')
                }
              >
                {label}
              </NavLink>
            ))}
            {isAuthenticated && (
              <button type="button" className="py-3.5 text-left text-base text-muted-foreground hover:text-foreground" onClick={() => void logout()}>
                Log out
              </button>
            )}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  )
}

export function StorefrontLayout() {
  const links = useStoreLinks()

  // On <body> rather than the wrapper, so portalled dialogs and menus get the storefront palette
  useEffect(() => {
    document.body.classList.add('theme-storefront')
    return () => document.body.classList.remove('theme-storefront')
  }, [])

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75">
        <div className="mx-auto grid h-16 w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1">
            <MobileMenu />
            <Wordmark />
          </div>
          <nav aria-label="Store" className="hidden items-center gap-8 sm:flex">
            {links.map(({ to, label }) => (
              <NavLink key={to} to={to} className={navLinkClass}>{label}</NavLink>
            ))}
          </nav>
          {/* Pinned to the last column: on mobile the nav is hidden and would leave it in the middle one */}
          <div className="col-start-3 flex items-center justify-end gap-1">
            <AccountMenu />
            <CartButton />
          </div>
        </div>
      </header>
      <div className="flex-1">
        <PageErrorBoundary>
          <Suspense fallback={<PageSkeleton className="mx-auto w-full max-w-7xl space-y-4 px-4 py-8 sm:px-6 lg:px-8" />}>
            <Outlet />
          </Suspense>
        </PageErrorBoundary>
      </div>
      <footer className="border-t">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-12 sm:grid-cols-[1fr_auto] sm:px-6 lg:px-8">
          <div className="grid content-start gap-3">
            <Wordmark />
            <p className="max-w-xs text-sm text-muted-foreground">Considered essentials, chosen to be used often and kept for years.</p>
          </div>
          <nav aria-label="Footer" className="flex gap-8 text-sm">
            {links.map(({ to, label }) => (
              <Link key={to} to={to} className="text-muted-foreground transition-colors hover:text-foreground">{label}</Link>
            ))}
            <Link to="/cart" className="text-muted-foreground transition-colors hover:text-foreground">Cart</Link>
          </nav>
        </div>
        <Separator />
        <p className="mx-auto w-full max-w-7xl px-4 py-6 text-xs text-muted-foreground sm:px-6 lg:px-8">
          © {new Date().getFullYear()} Commerce
        </p>
      </footer>
    </div>
  )
}
