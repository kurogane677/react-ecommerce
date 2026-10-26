import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { CheckIcon, ShoppingBagIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/AuthContext'
import { useCart } from '@/features/cart/CartContext'
import type { Product } from '@/features/catalog/types'

const ADDED_FEEDBACK_MS = 2_000

export function AddToCartButton({ product }: { product: Product }) {
  const { isAuthenticated } = useAuth()
  const { cart, addItem } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(false), ADDED_FEEDBACK_MS)
    return () => clearTimeout(timer)
  }, [added])

  const inCart = cart?.items.find((line) => line.productId === product.id)?.quantity ?? 0
  const soldOut = product.stock <= 0
  const maxedOut = !soldOut && inCart >= product.stock

  async function add() {
    // The cart is per account, so guests sign in first and come back to the same page
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname + location.search } })
      return
    }
    setBusy(true)
    setError(null)
    try {
      await addItem(product.id)
      setAdded(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  let label = 'Add to cart'
  if (soldOut) label = 'Sold out'
  else if (maxedOut) label = 'All stock in cart'
  else if (busy) label = 'Adding…'
  else if (added) label = 'Added'

  return (
    <div className="grid gap-1.5">
      <Button
        variant={added ? 'secondary' : 'outline'}
        className="h-9 w-full"
        disabled={soldOut || maxedOut || busy}
        onClick={() => void add()}
        aria-label={`${label}: ${product.name}`}
      >
        {added ? <CheckIcon data-icon="inline-start" aria-hidden /> : <ShoppingBagIcon data-icon="inline-start" aria-hidden />}
        {label}
      </Button>
      <p aria-live="polite" className="min-h-4 text-xs">
        {error ? (
          <span className="text-destructive">{error}</span>
        ) : (
          inCart > 0 && (
            <span className="text-muted-foreground">
              {inCart} in cart ·{' '}
              <Link to="/cart" className="font-medium text-foreground underline-offset-4 hover:underline">View cart</Link>
            </span>
          )
        )}
      </p>
    </div>
  )
}
