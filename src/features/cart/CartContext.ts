import { createContext, useContext } from 'react'
import type { Cart } from './types'

export interface CartContextValue {
  // null while loading, signed out, or after a failed load
  cart: Cart | null
  error: string | null
  reload: () => void
  // Each mutation rejects with a user-facing error and leaves the cart as it was
  addItem: (productId: string, quantity?: number) => Promise<void>
  updateQuantity: (itemId: string, quantity: number) => Promise<void>
  removeItem: (itemId: string) => Promise<void>
  clear: () => Promise<void>
  // Checkout empties the cart on the backend; this mirrors it without another request
  markCheckedOut: () => void
}

export const CartContext = createContext<CartContextValue | null>(null)

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside <CartProvider>')
  return context
}
