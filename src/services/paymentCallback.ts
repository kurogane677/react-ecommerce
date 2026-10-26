import { api, MOCK_API_ENABLED } from './api'

// Query strings already reported, so StrictMode's double effects and remounts send it once
const reported = new Set<string>()

// GET /payments/callback (docs/specs/user-membership-payment.md) tells the backend the browser came
// back from Midtrans. It changes no state (the webhook is the source of truth), so it's
// fire-and-forget and failures are ignored. A finish page without transaction_status is the page
// waiting for the payment tab, not a return from Midtrans, so it isn't reported.
export function reportPaymentReturn(searchParams: URLSearchParams) {
  const orderId = searchParams.get('order_id')
  const transactionStatus = searchParams.get('transaction_status')
  if (MOCK_API_ENABLED || !orderId || !transactionStatus) return
  const params = {
    order_id: orderId,
    status_code: searchParams.get('status_code') ?? undefined,
    transaction_status: transactionStatus,
  }
  const key = JSON.stringify(params)
  if (reported.has(key)) return
  reported.add(key)
  api.get('/payments/callback', { params }).catch(() => {})
}
