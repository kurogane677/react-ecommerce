import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CircleCheckIcon, CircleXIcon, HourglassIcon, LoaderCircleIcon, type LucideIcon } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { pendingCheckout } from '@/features/membership/checkout'
import { membershipService } from '@/features/membership/service'
import type { PendingCheckout } from '@/features/membership/checkout'
import { titleCase, type Membership } from '@/features/membership/types'
import { errorMessage } from '@/lib/errorMessage'
import { refreshPaymentStatus } from '@/services/paymentCallback'
import { cn } from 'cn'

// The transaction status Midtrans reports is only a hint for what to show: the membership is
// activated by the backend from the verified webhook.
const FAILED_STATUSES = ['deny', 'cancel', 'expire', 'failure']
// Back from Midtrans, the webhook usually lands within seconds
const POLL_INTERVAL_MS = 3_000
const MAX_POLLS = 10

// The paid plan is in place once the current membership is active at its rank, and for a renewal
// once it ends later than before (the plan was already active at that rank)
function isSettled(current: Membership | null, checkout: PendingCheckout | null) {
  if (current?.status !== 'ACTIVE') return false
  if (!checkout) return true
  if (current.rank !== checkout.rank) return false
  return !checkout.renewedFrom || (current.expiresAt !== null && Date.parse(current.expiresAt) > Date.parse(checkout.renewedFrom))
}

type View = 'checking' | 'waiting' | 'active' | 'failed' | 'delayed'

const views: Record<View, { icon: LucideIcon; tone: string; title: string }> = {
  checking: { icon: LoaderCircleIcon, tone: 'text-muted-foreground animate-spin motion-reduce:animate-none', title: 'Confirming your payment' },
  waiting: { icon: HourglassIcon, tone: 'text-warning', title: 'Waiting for your payment' },
  active: { icon: CircleCheckIcon, tone: 'text-success', title: 'Your membership is active' },
  failed: { icon: CircleXIcon, tone: 'text-destructive', title: "Payment wasn't completed" },
  delayed: { icon: HourglassIcon, tone: 'text-warning', title: 'Payment is still being confirmed' },
}

interface Props {
  // Midtrans' order_id, which is the membership payment ID
  orderId: string | null
  transactionStatus: string | null
}

export default function MembershipPaymentFinishPage({ orderId, transactionStatus }: Props) {
  const failed = FAILED_STATUSES.includes(transactionStatus ?? '')
  const [checkout] = useState(() => {
    const stored = pendingCheckout.get()
    return !orderId || stored?.paymentId === orderId ? stored : null
  })
  const [membership, setMembership] = useState<Membership | null>(null)
  const [polls, setPolls] = useState(0)
  const [round, setRound] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const activated = isSettled(membership, checkout)

  useEffect(() => {
    if (failed) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    let attempt = 0
    async function poll() {
      try {
        if (orderId) await refreshPaymentStatus(orderId)
        const current = await membershipService.getMembership()
        if (cancelled) return
        attempt += 1
        setMembership(current)
        setPolls(attempt)
        setError(null)
        if (isSettled(current, checkout)) pendingCheckout.clear()
        else if (attempt < MAX_POLLS) timer = setTimeout(() => void poll(), POLL_INTERVAL_MS)
      } catch (err) {
        if (!cancelled) setError(errorMessage(err))
      }
    }
    void poll()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [failed, checkout, round, orderId])

  function checkAgain() {
    setPolls(0)
    setError(null)
    setRound((value) => value + 1)
  }

  const plan = checkout ? titleCase(checkout.tierName) : 'membership'
  let view: View = 'checking'
  if (failed) view = 'failed'
  else if (activated) view = 'active'
  else if (polls >= MAX_POLLS || error) view = 'delayed'
  else if (transactionStatus === 'pending') view = 'waiting'
  const renewal = Boolean(checkout?.renewedFrom)
  const { icon: Icon, tone } = views[view]
  const title = renewal && view === 'active' ? 'Your membership is renewed' : views[view].title
  const canReopen = Boolean(checkout?.redirectUrl) && (view === 'waiting' || view === 'delayed')

  const description: Record<View, string> = {
    checking: `Hang tight while we confirm the payment for your ${plan} plan. This usually takes a few seconds.`,
    waiting: `Complete the payment using the instructions from the payment page. Your ${plan} plan ${renewal ? 'is extended' : 'activates'} as soon as it's received.`,
    active: membership?.expiresAt
      ? `${titleCase(membership.tierName)} is active until ${new Date(membership.expiresAt).toLocaleDateString(undefined, { dateStyle: 'long' })}.`
      : `${membership ? titleCase(membership.tierName) : 'Your plan'} is active.`,
    failed: renewal
      ? `Your ${plan} plan wasn't renewed and you haven't been charged. It stays active until its current end date.`
      : `Your ${plan} plan wasn't activated and you haven't been charged. You can try again whenever you're ready.`,
    delayed: `We haven't received the confirmation yet. If you've paid, your ${plan} plan will show as ${renewal ? 'renewed' : 'active'} on the Membership tab within a few minutes.`,
  }

  return (
    <main className="mx-auto grid w-full max-w-lg px-4 py-12 sm:px-6">
      <Card>
        <CardHeader className="justify-items-center gap-3 text-center">
          <Icon className={`size-10 ${tone}`} aria-hidden />
          <CardTitle className="text-xl">{title}</CardTitle>
          <CardDescription aria-live="polite">{description[view]}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-2">
          {canReopen && (
            <a href={checkout!.redirectUrl} className={cn(buttonVariants({ variant: 'outline' }))}>
              Open payment page again
            </a>
          )}
          {view === 'delayed' && <Button variant="outline" onClick={checkAgain}>Check again</Button>}
          <Link to="/?tab=membership" className={cn(buttonVariants({ variant: view === 'active' || view === 'failed' ? 'default' : 'outline' }))}>
            {view === 'failed' ? 'Back to plans' : 'Go to membership'}
          </Link>
        </CardContent>
        {error && view === 'delayed' && <p className="px-6 text-center text-sm text-muted-foreground">Last check failed: {error}</p>}
      </Card>
    </main>
  )
}
