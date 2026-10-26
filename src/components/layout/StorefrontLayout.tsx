import { Link, NavLink, Outlet } from 'react-router'
import { ShoppingBagIcon } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { useCart } from '@/features/cart/CartContext'
import { cn } from 'cn'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn('text-sm transition-colors hover:text-foreground', isActive ? 'text-foreground' : 'text-muted-foreground')

function CartLink() {
  const { cart } = useCart()
  const count = cart?.totalQuantity ?? 0
  return (
    <NavLink
      to="/cart"
      aria-label={count > 0 ? `Cart, ${count} ${count === 1 ? 'item' : 'items'}` : 'Cart'}
      className={({ isActive }) =>
        cn('relative grid size-9 place-items-center rounded-lg transition-colors hover:bg-muted', isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')
      }
    >
      <ShoppingBagIcon className="size-5" aria-hidden />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[0.65rem] font-semibold text-primary-foreground tabular-nums">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </NavLink>
  )
}

export function StorefrontLayout() {
  const { isAuthenticated, hasRole } = useAuth()

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link to="/catalog" className="font-serif text-xl font-medium tracking-tight">Commerce</Link>
          <nav aria-label="Store" className="flex items-center gap-4 sm:gap-6">
            <NavLink to="/catalog" className={linkClass}>Catalog</NavLink>
            {isAuthenticated && hasRole('SELLER', 'ADMIN') && (
              <NavLink to="/admin/catalog" className={linkClass}>Admin</NavLink>
            )}
            {isAuthenticated ? (
              <NavLink to="/" className={linkClass}>Account</NavLink>
            ) : (
              <NavLink to="/login" className={linkClass}>Sign in</NavLink>
            )}
            <CartLink />
          </nav>
        </div>
      </header>
      <div className="flex-1">
        <Outlet />
      </div>
      <footer className="border-t">
        <p className="mx-auto w-full max-w-7xl px-4 py-6 text-xs text-muted-foreground sm:px-6 lg:px-8">
          © {new Date().getFullYear()} Commerce
        </p>
      </footer>
    </div>
  )
}
