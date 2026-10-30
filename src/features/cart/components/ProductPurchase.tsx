import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { CheckIcon, MinusIcon, PlusIcon, ShoppingBagIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/AuthContext'
import { useCart } from '@/features/cart/CartContext'
import { formatPrice } from '@/features/catalog/format'
import type { Product } from '@/features/catalog/types'
import { chargedUnitPrice } from '@/features/checkout/charge'

const ADDED_FEEDBACK_MS = 2_000

const stepButton =
  'grid size-11 cursor-pointer place-items-center text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent'

// Quantity stepper and "Add to cart" for the product page. The quantity can't go over the stock
// left after what's already in the cart, since the backend rejects that.
export function ProductPurchase({ product }: { product: Product }) {
  const { isAuthenticated } = useAuth()
  const { cart, addItem } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const [draft, setDraft] = useState('1')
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
  const available = Math.max(0, product.stock - inCart)
  const maxedOut = !soldOut && available === 0
  const quantity = Math.min(Math.max(1, Number.parseInt(draft, 10) || 1), Math.max(1, available))
  const canAdd = !soldOut && !maxedOut && !busy

  function setQuantity(next: number) {
    setDraft(String(Math.min(Math.max(1, next), Math.max(1, available))))
  }

  async function add() {
    // The cart is per account, so guests sign in first and come back to this page
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname + location.search } })
      return
    }
    setBusy(true)
    setError(null)
    try {
      await addItem(product.id, quantity)
      setAdded(true)
      setDraft('1')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  let label = `Add to cart · ${formatPrice(chargedUnitPrice(product.price) * quantity)}`
  if (soldOut) label = 'Sold out'
  else if (maxedOut) label = 'All available stock is in your cart'
  else if (busy) label = 'Adding…'
  else if (added) label = 'Added to cart'

  return (
    <div className="grid gap-3">
      {!soldOut && (
        <div className="flex items-center gap-4">
          <div role="group" aria-label="Quantity" className="flex w-fit items-center overflow-hidden rounded-full border">
            <button type="button" className={stepButton} aria-label="Decrease quantity" disabled={!canAdd || quantity <= 1} onClick={() => setQuantity(quantity - 1)}>
              <MinusIcon className="size-4" aria-hidden />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={Math.max(1, available)}
              value={draft}
              disabled={!canAdd}
              aria-label="Quantity"
              onChange={(event) => setDraft(event.target.value)}
              onBlur={() => setQuantity(quantity)}
              className="h-11 w-12 [appearance:textfield] bg-transparent text-center text-base font-medium tabular-nums outline-none focus-visible:bg-muted disabled:opacity-40 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button type="button" className={stepButton} aria-label="Increase quantity" disabled={!canAdd || quantity >= available} onClick={() => setQuantity(quantity + 1)}>
              <PlusIcon className="size-4" aria-hidden />
            </button>
          </div>
          {available > 0 && available <= 10 && (
            <p className="text-sm text-muted-foreground">Max {available}</p>
          )}
        </div>
      )}

      <Button
        size="lg"
        variant={added ? 'secondary' : 'default'}
        className="h-12 w-full rounded-full text-base"
        disabled={!canAdd}
        onClick={() => void add()}
      >
        {added ? <CheckIcon data-icon="inline-start" aria-hidden /> : <ShoppingBagIcon data-icon="inline-start" aria-hidden />}
        {label}
      </Button>

      <p aria-live="polite" className="min-h-5 text-sm">
        {error ? (
          <span className="text-destructive">{error}</span>
        ) : (
          inCart > 0 && (
            <span className="text-muted-foreground">
              {inCart} in your cart ·{' '}
              <Link to="/cart" className="font-medium text-foreground underline-offset-4 hover:underline">View cart</Link>
            </span>
          )
        )}
      </p>
    </div>
  )
}
