import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { CreditCardIcon, FlaskConicalIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPrice } from '@/features/catalog/format'
import { pendingCheckout } from '@/features/membership/checkout'
import { paymentSimulator } from '@/features/membership/mockPaymentService'
import { titleCase, type MembershipPayment } from '@/features/membership/types'
import { errorMessage } from '@/lib/errorMessage'

// Stands in for the Midtrans Snap page while VITE_USE_MOCK_MEMBERSHIP_PAYMENT is on. Paying here
// plays the webhook (activates the membership), then returns to the finish URL like Midtrans does.
export default function MembershipPaymentSimulatorPage() {
  const [searchParams] = useSearchParams()
  const paymentId = searchParams.get('payment') ?? ''
  const navigate = useNavigate()
  const [payment, setPayment] = useState<MembershipPayment | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'PAID' | 'FAILED' | null>(null)
  const checkout = pendingCheckout.get()
  const plan = checkout?.paymentId === paymentId ? titleCase(checkout.tierName) : 'Membership'

  useEffect(() => {
    let cancelled = false
    paymentSimulator
      .getPayment(paymentId)
      .then((next) => !cancelled && setPayment(next))
      .catch((err) => !cancelled && setError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [paymentId])

  async function finish(outcome: 'PAID' | 'FAILED') {
    setBusy(outcome)
    setError(null)
    try {
      await paymentSimulator.complete(paymentId, outcome)
      const status = outcome === 'PAID' ? 'settlement' : 'cancel'
      navigate(`/membership/payment/finish?order_id=${paymentId}&status_code=${outcome === 'PAID' ? 200 : 202}&transaction_status=${status}`, { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(null)
    }
  }

  return (
    <main className="grid min-h-svh place-items-center bg-muted/40 px-4 py-10">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <Badge variant="warning" className="mb-1">
            <FlaskConicalIcon data-icon="inline-start" aria-hidden /> Test mode
          </Badge>
          <CardTitle className="text-lg">Payment simulator</CardTitle>
          <CardDescription>Replaces the Midtrans payment page until the backend supports membership payments. No money is charged.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {payment ? (
            <dl className="grid gap-2 rounded-lg bg-muted/60 p-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Item</dt><dd className="font-medium">{plan} plan · 1 month</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Total</dt><dd className="font-semibold tabular-nums">{formatPrice(payment.amount)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Status</dt><dd>{titleCase(payment.status)}</dd></div>
            </dl>
          ) : !error && <Skeleton className="h-24 rounded-lg" />}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </CardContent>
        <CardFooter className="grid gap-2">
          <Button disabled={!payment || payment.status !== 'PENDING' || busy !== null} onClick={() => void finish('PAID')}>
            <CreditCardIcon data-icon="inline-start" aria-hidden />
            {busy === 'PAID' ? 'Processing…' : payment ? `Pay ${formatPrice(payment.amount)}` : 'Pay'}
          </Button>
          <Button variant="outline" disabled={!payment || payment.status !== 'PENDING' || busy !== null} onClick={() => void finish('FAILED')}>
            {busy === 'FAILED' ? 'Cancelling…' : 'Cancel payment'}
          </Button>
        </CardFooter>
      </Card>
    </main>
  )
}
