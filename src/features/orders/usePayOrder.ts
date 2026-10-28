import { useState } from 'react'
import { checkoutService } from '@/features/checkout/service'
import { errorMessage } from '@/lib/errorMessage'

// Pays a PENDING order the same way checkout does: the buyer goes to Midtrans, which returns to
// the finish page. Each call starts a fresh Snap transaction.
export function usePayOrder() {
  const [payingId, setPayingId] = useState<string | null>(null)
  const [error, setError] = useState<{ orderId: string; message: string } | null>(null)

  async function pay(orderId: string) {
    setPayingId(orderId)
    setError(null)
    try {
      const payment = await checkoutService.startPayment(orderId)
      if (!payment.redirectUrl) throw new Error("The payment page couldn't be opened. Please try again.")
      window.location.assign(payment.redirectUrl)
    } catch (err) {
      setError({ orderId, message: errorMessage(err) })
      setPayingId(null)
    }
  }

  return { pay, payingId, error }
}
