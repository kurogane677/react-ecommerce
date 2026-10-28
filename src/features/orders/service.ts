import { isAxiosError } from 'axios'
import { api, MOCK_API_ENABLED, unwrap } from '@/services/api'
import type { OrderDetail } from './types'

function requireRealSession() {
  if (MOCK_API_ENABLED) throw new Error('Orders need the real backend. Set VITE_USE_MOCK_API=false and log in again.')
}

// Newest first, not paged
export const orderService = {
  async getOrders(): Promise<OrderDetail[]> {
    requireRealSession()
    return unwrap<OrderDetail[]>(await api.get('/orders'))
  },
  // Admin only: every customer's orders
  async getAllOrders(): Promise<OrderDetail[]> {
    requireRealSession()
    return unwrap<OrderDetail[]>(await api.get('/orders/all'))
  },
  // The owner or an admin; anyone else gets 403
  async getOrder(id: string): Promise<OrderDetail> {
    requireRealSession()
    try {
      return unwrap<OrderDetail>(await api.get(`/orders/${id}`))
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined
      if (status === 404 || status === 403) throw new Error("We couldn't find this order.", { cause: error })
      throw error
    }
  },
}
