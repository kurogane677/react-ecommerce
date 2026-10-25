// The plan being paid for, kept across the redirect to the payment page so the finish page
// knows which membership to wait for. Per tab, and optional: the finish page works without it.
export interface PendingCheckout {
  paymentId: string
  tierName: string
  rank: number
}

const KEY = 'membership-checkout'

export const pendingCheckout = {
  get(): PendingCheckout | null {
    try {
      const raw = sessionStorage.getItem(KEY)
      return raw ? (JSON.parse(raw) as PendingCheckout) : null
    } catch {
      return null
    }
  },
  set(checkout: PendingCheckout) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(checkout))
    } catch {
      // The finish page then shows a generic result
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(KEY)
    } catch {
      // Nothing stored to clear
    }
  },
}
