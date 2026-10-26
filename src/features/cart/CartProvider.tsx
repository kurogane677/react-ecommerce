import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import { errorMessage } from '@/lib/errorMessage'
import { CartContext } from './CartContext'
import { cartService } from './service'
import { emptyCart, withItem, withoutItem, type Cart } from './types'

interface Loaded {
  // The user the cart belongs to, so another user's cart never shows after switching accounts
  userId: string
  cart: Cart | null
  error: string | null
}

// One cart per signed-in user, loaded once and kept in sync from mutation responses
export function CartProvider({ children }: { children: ReactNode }) {
  const userId = useAuth().user?.id ?? null
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    cartService
      .getCart()
      .then((cart) => !cancelled && setLoaded({ userId, cart, error: null }))
      .catch((err) => !cancelled && setLoaded({ userId, cart: null, error: errorMessage(err) }))
    return () => {
      cancelled = true
    }
  }, [userId, reloadKey])

  const current = userId && loaded?.userId === userId ? loaded : null
  const cart = current?.cart ?? null

  function apply(update: (cart: Cart) => Cart) {
    if (!userId) return
    setLoaded((previous) => ({ userId, cart: update(previous?.userId === userId && previous.cart ? previous.cart : emptyCart), error: null }))
  }

  async function run(action: () => Promise<void>) {
    try {
      await action()
    } catch (err) {
      throw new Error(errorMessage(err), { cause: err })
    }
  }

  return (
    <CartContext
      value={{
        cart,
        error: current?.error ?? null,
        reload: () => setReloadKey((key) => key + 1),
        addItem: (productId, quantity = 1) =>
          run(async () => {
            const item = await cartService.addItem(productId, quantity)
            apply((previous) => withItem(previous, item))
          }),
        updateQuantity: (itemId, quantity) =>
          run(async () => {
            const next = await cartService.updateQuantity(itemId, quantity)
            apply(() => next)
          }),
        removeItem: (itemId) =>
          run(async () => {
            await cartService.removeItem(itemId)
            apply((previous) => withoutItem(previous, itemId))
          }),
        clear: () =>
          run(async () => {
            await cartService.clear()
            apply(() => emptyCart)
          }),
        markCheckedOut: () => apply(() => emptyCart),
      }}
    >
      {children}
    </CartContext>
  )
}
