// The plan being paid for, so the finish page knows which membership to wait for. In
// localStorage because the Midtrans tab lands on the finish page too and sessionStorage is per
// tab. Optional: the finish page works without it.
export interface PendingCheckout {
  paymentId: string
  tierName: string
  rank: number
  // Midtrans payment page, so the waiting page can reopen it
  redirectUrl?: string
  // Set for a renewal: the plan is already active, so it counts as done once it ends later than this
  renewedFrom?: string
}

const KEY = 'membership-checkout'

export const pendingCheckout = {
  get(): PendingCheckout | null {
    try {
      const raw = localStorage.getItem(KEY)
      return raw ? (JSON.parse(raw) as PendingCheckout) : null
    } catch {
      return null
    }
  },
  set(checkout: PendingCheckout) {
    try {
      localStorage.setItem(KEY, JSON.stringify(checkout))
    } catch {
      // The finish page then shows a generic result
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
