import { isAxiosError } from 'axios'
import { api, MOCK_API_ENABLED, unwrap } from '@/services/api'
import type { Cart, CartItem } from './types'

// The cart lives on the backend and needs a real session; a mock token would get a 401 and end it
function requireRealSession() {
  if (MOCK_API_ENABLED) throw new Error('The cart needs the real backend. Set VITE_USE_MOCK_API=false and log in again.')
}

// The backend answers 404 with a generic "Resource not found"
async function withNotFound<T>(request: () => Promise<T>, message: string): Promise<T> {
  try {
    return await request()
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) throw new Error(message, { cause: error })
    throw error
  }
}

export const cartService = {
  async getCart(): Promise<Cart> {
    requireRealSession()
    return unwrap<Cart>(await api.get('/cart'))
  },
  // Adds to the quantity already in the cart; the backend rejects going over the stock
  async addItem(productId: string, quantity: number): Promise<CartItem> {
    requireRealSession()
    return withNotFound(
      async () => unwrap<CartItem>(await api.post('/cart/items', { productId, quantity })),
      'This product is no longer available',
    )
  },
  // Sets the quantity and answers with the whole cart
  async updateQuantity(itemId: string, quantity: number): Promise<Cart> {
    requireRealSession()
    return withNotFound(
      async () => unwrap<Cart>(await api.put(`/cart/items/${itemId}`, { quantity })),
      'This item is no longer in your cart',
    )
  },
  async removeItem(itemId: string): Promise<void> {
    requireRealSession()
    await withNotFound(() => api.delete(`/cart/items/${itemId}`), 'This item is no longer in your cart')
  },
  async clear(): Promise<void> {
    requireRealSession()
    await api.delete('/cart')
  },
}
