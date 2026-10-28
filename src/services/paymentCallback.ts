import { api, MOCK_API_ENABLED } from './api'

// GET /payments/callback?order_id=… makes the backend look the transaction up with Midtrans
// (Status API) and apply that answer the same way as the signed webhook. The finish page calls it
// on every poll, so payments settle even when the webhook can't reach the backend (local
// development). Whatever the redirect's query string says is not sent: the backend ignores it.
// Resolves to Midtrans' transaction_status, or null when there's none yet or the check failed.
export async function refreshPaymentStatus(orderId: string): Promise<string | null> {
  if (MOCK_API_ENABLED) return null
  try {
    const { data } = await api.get<{ data?: { transactionStatus?: string | null } }>('/payments/callback', { params: { order_id: orderId } })
    return data.data?.transactionStatus ?? null
  } catch {
    return null
  }
}
