import type { Order } from './types'

// The order being paid for, so the finish page can show what was ordered: the backend has no
// endpoint to read an order back. In localStorage because the Midtrans tab lands on the finish
// page too and sessionStorage is per tab. Optional, and cleared once the order is settled.
const KEY = 'order-checkout'

export const pendingOrder = {
  get(): Order | null {
    try {
      const raw = localStorage.getItem(KEY)
      return raw ? (JSON.parse(raw) as Order) : null
    } catch {
      return null
    }
  },
  set(order: Order) {
    try {
      localStorage.setItem(KEY, JSON.stringify(order))
    } catch {
      // The finish page then shows the payment status without the item list
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY)
    } catch {
      // Nothing stored to clear
    }
  },
}
