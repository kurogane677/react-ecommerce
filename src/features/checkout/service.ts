import { isAxiosError } from 'axios'
import { api, MOCK_API_ENABLED, unwrap } from '@/services/api'
import type { Order, OrderPayment } from './types'

function requireRealSession() {
  if (MOCK_API_ENABLED) throw new Error('Checkout needs the real backend. Set VITE_USE_MOCK_API=false and log in again.')
}

export const checkoutService = {
  // Turns the whole cart into a PENDING order, reserves the stock and empties the cart. Reusing
  // the key returns the same order, so a retried or double-submitted checkout can't order twice.
  async placeOrder(shippingAddressId: string, idempotencyKey: string): Promise<Order> {
    requireRealSession()
    try {
      return unwrap<Order>(await api.post('/Checkout', { shippingAddressId }, { headers: { 'Idempotency-Key': idempotencyKey } }))
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) {
        throw new Error('That address or a product in your cart is no longer available', { cause: error })
      }
      throw error
    }
  },
  // Creates a Midtrans Snap transaction for a PENDING order; calling it again gives a fresh one
  async startPayment(orderId: string): Promise<OrderPayment> {
    requireRealSession()
    try {
      return unwrap<OrderPayment>(await api.post(`/orders/${orderId}/payments`, { method: 'midtrans' }))
    } catch (error) {
      // The backend hides the reason: an order that's already paid or cancelled answers 404 too
      if (isAxiosError(error) && error.response?.status === 404) {
        throw new Error('This order can no longer be paid. It may already be paid or cancelled.', { cause: error })
      }
      throw error
    }
  },
  // Answers 404 for an ID that isn't an order (e.g. a membership payment)
  async getPayments(orderId: string): Promise<OrderPayment[]> {
    requireRealSession()
    return unwrap<OrderPayment[]>(await api.get(`/orders/${orderId}/payments`))
  },
}
