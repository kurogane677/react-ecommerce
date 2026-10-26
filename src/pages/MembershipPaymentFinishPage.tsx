import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CircleCheckIcon, CircleXIcon, ExternalLinkIcon, HourglassIcon, LoaderCircleIcon, type LucideIcon } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { pendingCheckout } from '@/features/membership/checkout'
import { membershipService } from '@/features/membership/service'
import type { PendingCheckout } from '@/features/membership/checkout'
import { titleCase, type Membership } from '@/features/membership/types'
import { errorMessage } from '@/lib/errorMessage'

// The transaction status Midtrans reports is only a hint for what to show: the membership is
// activated by the backend from the verified webhook.
const FAILED_STATUSES = ['deny', 'cancel', 'expire', 'failure']
// Back from Midtrans, the webhook usually lands within seconds
const POLL_INTERVAL_MS = 3_000
const MAX_POLLS = 10
// While Midtrans is open in another tab, the buyer may take minutes to pay
const AWAIT_POLL_INTERVAL_MS = 5_000
const AWAIT_MAX_POLLS = 120

// The paid plan is in place once the current membership is active at its rank, and for a renewal
// once it ends later than before (the plan was already active at that rank)
function isSettled(current: Membership | null, checkout: PendingCheckout | null) {
  if (current?.status !== 'ACTIVE') return false
  if (!checkout) return true
  if (current.rank !== checkout.rank) return false
  return !checkout.renewedFrom || (current.expiresAt !== null && Date.parse(current.expiresAt) > Date.parse(checkout.renewedFrom))
}

type View = 'checking' | 'paying' | 'waiting' | 'active' | 'failed' | 'delayed'

const views: Record<View, { icon: LucideIcon; tone: string; title: string }> = {
  checking: { icon: LoaderCircleIcon, tone: 'text-muted-foreground animate-spin motion-reduce:animate-none', title: 'Confirming your payment' },
  paying: { icon: ExternalLinkIcon, tone: 'text-muted-foreground', title: 'Finish paying in the new tab' },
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
  // Midtrans is open in another tab for a payment started from this browser
  const awaiting = !transactionStatus && checkout !== null
  const pollInterval = awaiting ? AWAIT_POLL_INTERVAL_MS : POLL_INTERVAL_MS
  const maxPolls = awaiting ? AWAIT_MAX_POLLS : MAX_POLLS
  const [membership, setMembership] = useState<Membership | null>(null)
  const [polls, setPolls] = useState(0)
  const [round, setRound] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const activated = isSettled(membership, checkout)
  const done = failed || activated

  useEffect(() => {
    if (failed) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    let attempt = 0
    async function poll() {
      try {
        const current = await membershipService.getMembership()
        if (cancelled) return
        attempt += 1
        setMembership(current)
        setPolls(attempt)
        setError(null)
        if (isSettled(current, checkout)) pendingCheckout.clear()
        else if (attempt < maxPolls) timer = setTimeout(() => void poll(), pollInterval)
      } catch (err) {
        if (!cancelled) setError(errorMessage(err))
      }
    }
    void poll()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [failed, checkout, round, maxPolls, pollInterval])

  function checkAgain() {
    setPolls(0)
    setError(null)
    setRound((value) => value + 1)
  }

  // Coming back from the payment tab checks right away instead of waiting for the next poll
  useEffect(() => {
    if (done) return
    function onVisible() {
      if (document.visibilityState !== 'visible') return
      setPolls(0)
      setError(null)
      setRound((value) => value + 1)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [done])

  const plan = checkout ? titleCase(checkout.tierName) : 'membership'
  let view: View = 'checking'
  if (failed) view = 'failed'
  else if (activated) view = 'active'
  else if (polls >= maxPolls || error) view = 'delayed'
  else if (transactionStatus === 'pending') view = 'waiting'
  else if (awaiting) view = 'paying'
  const renewal = Boolean(checkout?.renewedFrom)
  const { icon: Icon, tone } = views[view]
  const title = renewal && view === 'active' ? 'Your membership is renewed' : views[view].title
  const canReopen = Boolean(checkout?.redirectUrl) && (view === 'paying' || view === 'waiting' || view === 'delayed')

  const description: Record<View, string> = {
    checking: `Hang tight while we confirm the payment for your ${plan} plan. This usually takes a few seconds.`,
    paying: `We opened the Midtrans payment page in a new tab. Keep this page open: your ${plan} plan ${renewal ? 'is extended' : 'activates'} here as soon as the payment is received.`,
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
            <a href={checkout!.redirectUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline' })}>
              Open payment page again
            </a>
          )}
          {view === 'delayed' && <Button variant="outline" onClick={checkAgain}>Check again</Button>}
          <Link to="/?tab=membership" className={buttonVariants({ variant: view === 'active' || view === 'failed' ? 'default' : 'outline' })}>
            {view === 'failed' ? 'Back to plans' : 'Go to membership'}
          </Link>
        </CardContent>
        {error && view === 'delayed' && <p className="px-6 text-center text-sm text-muted-foreground">Last check failed: {error}</p>}
      </Card>
    </main>
  )
}
