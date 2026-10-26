import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { isAxiosError } from 'axios'
import { CircleCheckIcon, CircleXIcon, ExternalLinkIcon, HourglassIcon, LoaderCircleIcon, type LucideIcon } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPrice } from '@/features/catalog/format'
import { pendingOrder } from '@/features/checkout/pendingOrder'
import { checkoutService } from '@/features/checkout/service'
import type { OrderPayment } from '@/features/checkout/types'
import { pendingCheckout } from '@/features/membership/checkout'
import { errorMessage } from '@/lib/errorMessage'
import MembershipPaymentFinishPage from '@/pages/MembershipPaymentFinishPage'
import { reportPaymentReturn } from '@/services/paymentCallback'
import { announcePaymentReturn, onPaymentReturn, openPaymentTab } from '@/services/paymentTab'

// Midtrans has a single finish URL for every payment, so this page serves both orders and
// memberships. Midtrans' order_id is the order ID for orders and the payment ID for memberships.
//
// It is also the page that waits while Midtrans is open in another tab: then the URL has only
// order_id, and the status Midtrans reports arrives from the other tab once that tab lands here.
export default function PaymentFinishPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const orderId = searchParams.get('order_id')
  const [notAnOrder, setNotAnOrder] = useState(false)
  const [announced, setAnnounced] = useState<{ orderId: string; transactionStatus: string } | null>(null)

  useEffect(() => {
    reportPaymentReturn(searchParams)
    const returnedId = searchParams.get('order_id')
    const returnedStatus = searchParams.get('transaction_status')
    if (returnedId && returnedStatus) announcePaymentReturn({ orderId: returnedId, transactionStatus: returnedStatus })
  }, [searchParams])

  useEffect(() => onPaymentReturn(setAnnounced), [])

  const transactionStatus =
    searchParams.get('transaction_status') ?? (announced?.orderId === orderId ? announced.transactionStatus : null)

  // A new payment tab was opened: wait again, forgetting what Midtrans said about the last attempt
  function restart() {
    setAnnounced(null)
    if (orderId) setSearchParams({ order_id: orderId }, { replace: true })
  }

  // Remounted when the status changes, so polling starts over at the matching pace
  const key = `${orderId}:${transactionStatus}`
  const isMembership = !orderId || notAnOrder || pendingCheckout.get()?.paymentId === orderId
  if (isMembership) return <MembershipPaymentFinishPage key={key} orderId={orderId} transactionStatus={transactionStatus} />
  return (
    <OrderPaymentFinish
      key={key}
      orderId={orderId}
      transactionStatus={transactionStatus}
      onNotAnOrder={() => setNotAnOrder(true)}
      onRestart={restart}
    />
  )
}

const FAILED_STATUSES = ['deny', 'cancel', 'expire', 'failure']
// Back from Midtrans, the webhook usually lands within seconds
const POLL_INTERVAL_MS = 3_000
const MAX_POLLS = 10
// While Midtrans is open in another tab, the buyer may take minutes to pay
const AWAIT_POLL_INTERVAL_MS = 5_000
const AWAIT_MAX_POLLS = 120

type View = 'checking' | 'paying' | 'waiting' | 'paid' | 'failed' | 'cancelled' | 'delayed'

const views: Record<View, { icon: LucideIcon; tone: string; title: string }> = {
  checking: { icon: LoaderCircleIcon, tone: 'text-muted-foreground animate-spin motion-reduce:animate-none', title: 'Confirming your payment' },
  paying: { icon: ExternalLinkIcon, tone: 'text-muted-foreground', title: 'Finish paying in the new tab' },
  waiting: { icon: HourglassIcon, tone: 'text-warning', title: 'Waiting for your payment' },
  paid: { icon: CircleCheckIcon, tone: 'text-success', title: 'Thank you, your order is paid' },
  failed: { icon: CircleXIcon, tone: 'text-destructive', title: "Payment wasn't completed" },
  cancelled: { icon: CircleXIcon, tone: 'text-destructive', title: 'This order was cancelled' },
  delayed: { icon: HourglassIcon, tone: 'text-warning', title: 'Payment is still being confirmed' },
}

const description: Record<View, string> = {
  checking: 'Hang tight while we confirm your payment. This usually takes a few seconds.',
  paying: 'We opened the Midtrans payment page in a new tab. Keep this page open: it updates as soon as your payment is received.',
  waiting: "Complete the payment using the instructions from the payment page. We'll confirm your order as soon as it's received.",
  paid: "We've received your payment and your order is being prepared.",
  failed: "Your order is still reserved. You haven't been charged, and you can pay again now.",
  cancelled: "The payment expired or was cancelled, so the items went back on sale. You haven't been charged.",
  delayed: "We haven't received the confirmation yet. If you've paid, your order will be confirmed within a few minutes.",
}

interface OrderPaymentFinishProps {
  orderId: string
  transactionStatus: string | null
  onNotAnOrder: () => void
  onRestart: () => void
}

// The backend marks the order PAID or CANCELLED from the verified Midtrans webhook; the reported
// transaction status is only a hint for what to show meanwhile
function OrderPaymentFinish({ orderId, transactionStatus, onNotAnOrder, onRestart }: OrderPaymentFinishProps) {
  const awaiting = !transactionStatus
  const pollInterval = awaiting ? AWAIT_POLL_INTERVAL_MS : POLL_INTERVAL_MS
  const maxPolls = awaiting ? AWAIT_MAX_POLLS : MAX_POLLS
  const [order] = useState(() => {
    const stored = pendingOrder.get()
    return stored?.id === orderId ? stored : null
  })
  const [payment, setPayment] = useState<OrderPayment | null>(null)
  const [polls, setPolls] = useState(0)
  const [round, setRound] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)
  const settled = payment?.status === 'PAID' || payment?.status === 'CANCELLED'

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    let attempt = 0
    async function poll() {
      try {
        const payments = await checkoutService.getPayments(orderId)
        if (cancelled) return
        attempt += 1
        const latest = [...payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
        setPayment(latest)
        setPolls(attempt)
        setError(null)
        const done = latest?.status === 'PAID' || latest?.status === 'CANCELLED'
        if (done) pendingOrder.clear()
        else if (attempt < maxPolls) timer = setTimeout(() => void poll(), pollInterval)
      } catch (err) {
        if (cancelled) return
        // Not an order: the finish URL was for a membership payment
        if (isAxiosError(err) && err.response?.status === 404) onNotAnOrder()
        else setError(errorMessage(err))
      }
    }
    void poll()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [orderId, round, onNotAnOrder, maxPolls, pollInterval])

  function checkAgain() {
    setPolls(0)
    setError(null)
    setRound((value) => value + 1)
  }

  // Coming back from the payment tab checks right away instead of waiting for the next poll
  useEffect(() => {
    if (settled) return
    function onVisible() {
      if (document.visibilityState !== 'visible') return
      setPolls(0)
      setError(null)
      setRound((value) => value + 1)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [settled])

  // Starts a fresh Snap transaction for the same order in a new tab, then waits here again
  async function payAgain() {
    const tab = openPaymentTab()
    setPaying(true)
    setError(null)
    try {
      const next = await checkoutService.startPayment(orderId)
      if (!next.redirectUrl) throw new Error("The payment page couldn't be opened. Please try again.")
      if (!tab.open(next.redirectUrl)) {
        window.location.assign(next.redirectUrl)
        return
      }
      setPaying(false)
      onRestart()
      checkAgain()
    } catch (err) {
      tab.close()
      setError(errorMessage(err))
      setPaying(false)
    }
  }

  let view: View = 'checking'
  if (payment?.status === 'PAID') view = 'paid'
  else if (payment?.status === 'CANCELLED') view = 'cancelled'
  else if (FAILED_STATUSES.includes(transactionStatus ?? '')) view = 'failed'
  else if (polls >= maxPolls || (error && !payment)) view = 'delayed'
  else if (transactionStatus === 'pending') view = 'waiting'
  else if (awaiting) view = 'paying'
  const { icon: Icon, tone, title } = views[view]
  const canPayAgain = view === 'failed' || view === 'waiting' || view === 'delayed' || view === 'paying'
  let payLabel = 'Continue payment'
  if (paying) payLabel = 'Opening payment…'
  else if (view === 'failed') payLabel = 'Pay again'
  else if (view === 'paying') payLabel = 'Open payment page again'

  return (
    <main className="mx-auto grid w-full max-w-lg px-4 py-12 sm:px-6">
      <Card>
        <CardHeader className="justify-items-center gap-3 text-center">
          <Icon className={`size-10 ${tone}`} aria-hidden />
          <CardTitle className="text-xl">{title}</CardTitle>
          <CardDescription aria-live="polite">{description[view]}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <dl className="grid gap-2 rounded-lg bg-muted/60 p-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Order</dt>
              <dd className="font-mono text-xs">{orderId.slice(0, 8).toUpperCase()}</dd>
            </div>
            {order?.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-3">
                <dt className="min-w-0 truncate text-muted-foreground">{item.quantity} × {item.productName}</dt>
                <dd className="shrink-0 tabular-nums">{formatPrice(item.subtotal)}</dd>
              </div>
            ))}
            {(order || payment) && (
              <div className="flex justify-between gap-3 border-t pt-2 font-medium">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatPrice(order?.totalAmount ?? payment!.amount)}</dd>
              </div>
            )}
          </dl>
          <div className="flex flex-wrap justify-center gap-2">
            {canPayAgain && (
              <Button variant={view === 'paying' ? 'outline' : 'default'} disabled={paying} onClick={() => void payAgain()}>
                {payLabel}
              </Button>
            )}
            {view === 'delayed' && <Button variant="outline" onClick={checkAgain}>Check again</Button>}
            <Link to="/catalog" className={buttonVariants({ variant: canPayAgain ? 'outline' : 'default' })}>
              Continue shopping
            </Link>
          </div>
          {error && <p role="alert" className="text-center text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
    </main>
  )
}
