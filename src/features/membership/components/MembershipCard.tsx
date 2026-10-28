import { useState } from 'react'
import { BadgePercentIcon, CircleCheckIcon, CirclePauseIcon, ClockIcon, CreditCardIcon, CrownIcon, RefreshCwIcon, type LucideIcon } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPrice } from '@/features/catalog/format'
import {
  canActivate,
  canRenew,
  discountPercent,
  requiresPayment,
  titleCase,
  type Membership,
  type MembershipStatus,
  type MembershipTier,
} from '@/features/membership/types'
import { MOCK_API_ENABLED } from '@/services/api'
import { cn } from 'cn'

interface Props {
  membership: Membership | null
  // From GET /user/membership/tiers; null while loading
  tiers: MembershipTier[] | null
  tiersError: string | null
  onRetryTiers: () => void
  busy?: boolean
  // Paid tiers redirect to the payment page (renewing the active one extends it); free tiers
  // activate right away
  onActivate: (tier: MembershipTier) => Promise<boolean>
  onSuspend: () => Promise<boolean>
}

// Icon + text so the status never relies on color alone
const statusDisplay: Record<MembershipStatus, { label: string; variant: 'success' | 'warning' | 'secondary'; icon: LucideIcon }> = {
  ACTIVE: { label: 'Active', variant: 'success', icon: CircleCheckIcon },
  SUSPENDED: { label: 'Suspended', variant: 'warning', icon: CirclePauseIcon },
  EXPIRED: { label: 'Expired', variant: 'secondary', icon: ClockIcon },
}

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' })

function addMonth(iso: string) {
  const date = new Date(iso)
  date.setUTCMonth(date.getUTCMonth() + 1)
  return date.toISOString()
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

// Calendar days from today to the end date shown, both in local time. Rounding the time left up
// would count a partial day as a whole one. Math.round absorbs DST shifts of an hour.
function daysLeft(expiresAt: string | null) {
  if (!expiresAt) return null
  const days = (startOfDay(new Date(expiresAt)).getTime() - startOfDay(new Date()).getTime()) / 86_400_000
  return Math.max(0, Math.round(days))
}

export function MembershipStatusBadge({ status }: { status: MembershipStatus }) {
  const { label, variant, icon: Icon } = statusDisplay[status]
  return (
    <Badge variant={variant}>
      <Icon data-icon="inline-start" aria-hidden /> {label}
    </Badge>
  )
}

function CurrentMembership({ membership, busy, onSuspend, onRenew }: Pick<Props, 'busy' | 'onSuspend'> & { membership: Membership; onRenew?: () => void }) {
  const [confirming, setConfirming] = useState(false)
  // Closes even on failure so the dialog doesn't cover the page's error banner
  async function suspend() {
    await onSuspend()
    setConfirming(false)
  }
  const remaining = membership.status === 'ACTIVE' ? daysLeft(membership.expiresAt) : null
  const discount = discountPercent(membership.benefitsJson)
  return (
    <Card>
      <CardHeader>
        <CardDescription>Current plan</CardDescription>
        <CardTitle className="flex flex-wrap items-center gap-2 text-xl">
          <CrownIcon className="size-5 text-warning" aria-hidden /> {titleCase(membership.tierName)}
          <MembershipStatusBadge status={membership.status} />
        </CardTitle>
        {membership.status === 'ACTIVE' && (
          <CardAction className="flex gap-2">
            {onRenew && (
              <Button variant="outline" size="sm" disabled={busy} onClick={onRenew}>
                <RefreshCwIcon data-icon="inline-start" aria-hidden /> Renew
              </Button>
            )}
            <AlertDialog open={confirming} onOpenChange={setConfirming}>
              <AlertDialogTrigger render={<Button variant="outline" size="sm" disabled={busy} />}>Suspend</AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Suspend your {titleCase(membership.tierName)} membership?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Your benefits stop right away. To get them back you need to activate a plan again, which starts a new
                    one-month period.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep membership</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" disabled={busy} onClick={() => void suspend()}>
                    {busy ? 'Suspending…' : 'Suspend membership'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="grid gap-1">
            <dt className="text-muted-foreground">Started</dt>
            <dd>{formatDate(membership.startedAt)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-muted-foreground">{{ ACTIVE: 'Ends', EXPIRED: 'Ended', SUSPENDED: 'Period end' }[membership.status]}</dt>
            <dd>
              {membership.expiresAt ? formatDate(membership.expiresAt) : '—'}
              {remaining !== null && (
                <span className="text-muted-foreground"> · {remaining === 0 ? 'ends today' : `${remaining} ${remaining === 1 ? 'day' : 'days'} left`}</span>
              )}
            </dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-muted-foreground">Benefit</dt>
            <dd className="flex items-center gap-1.5">
              <BadgePercentIcon className="size-4 text-muted-foreground" aria-hidden />
              {discount > 0 ? `${discount}% off orders` : 'No discount'}
              {membership.status !== 'ACTIVE' && <span className="text-muted-foreground">(inactive)</span>}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}

function tierAction(membership: Membership | null, tier: MembershipTier) {
  if (canRenew(membership, tier)) return 'Renew'
  if (membership?.status === 'ACTIVE' && membership.rank === tier.rank) return 'Current plan'
  if (!canActivate(membership, tier)) return 'Included in your plan'
  return membership?.status === 'ACTIVE' ? 'Upgrade' : 'Activate'
}

export function MembershipCard({ membership, tiers, tiersError, onRetryTiers, busy, onActivate, onSuspend }: Props) {
  // The tier is kept after closing so the dialog text doesn't blank out during its exit animation
  const [pending, setPending] = useState<MembershipTier | null>(null)
  const [confirming, setConfirming] = useState(false)

  function choose(tier: MembershipTier) {
    setPending(tier)
    setConfirming(true)
  }

  // Closes even on failure so the dialog doesn't cover the page's error banner. A paid tier
  // moves on to the payment finish page on success, so closing then is harmless.
  async function confirm() {
    if (!pending) return
    await onActivate(pending)
    setConfirming(false)
  }

  const paid = pending ? requiresPayment(pending) : false
  const renewal = pending ? canRenew(membership, pending) : false
  const currentTier = membership && tiers?.find((tier) => canRenew(membership, tier))
  // A month on top of the current end date, as the backend extends it
  const renewedUntil = renewal && membership?.expiresAt ? addMonth(membership.expiresAt) : null

  return (
    <div className="grid gap-4">
      {membership ? (
        <CurrentMembership
          membership={membership}
          busy={busy}
          onSuspend={onSuspend}
          onRenew={currentTier ? () => choose(currentTier) : undefined}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No membership yet</CardTitle>
            <CardDescription>Pick a plan below to unlock member discounts on your orders.</CardDescription>
          </CardHeader>
        </Card>
      )}

      <section aria-labelledby="membership-plans" className="grid gap-3">
        <h2 id="membership-plans" className="font-medium">Plans</h2>
        {tiersError ? (
          <div className="grid justify-items-start gap-2">
            <p role="alert" className="text-sm text-destructive">Couldn't load the plans: {tiersError}</p>
            <Button variant="outline" size="sm" onClick={onRetryTiers}>Retry</Button>
          </div>
        ) : !tiers ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label="Loading plans">
            {[0, 1, 2, 3].map((i) => <li key={i}><Skeleton className="h-52 rounded-xl" /></li>)}
          </ul>
        ) : tiers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {MOCK_API_ENABLED
              ? 'Plans come from the backend only. Set VITE_USE_MOCK_API=false to see them.'
              : 'No plans are available right now. Please check back later.'}
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {tiers.map((tier) => {
              const isCurrent = membership?.status === 'ACTIVE' && membership.rank === tier.rank
              const action = tierAction(membership, tier)
              const discount = discountPercent(tier.benefitsJson)
              return (
                <li key={tier.id}>
                  <Card className={cn('h-full', isCurrent && 'ring-2 ring-foreground')}>
                    <CardHeader>
                      <CardDescription>{tier.description}</CardDescription>
                      <CardTitle className="text-lg">{titleCase(tier.name)}</CardTitle>
                    </CardHeader>
                    <CardContent className="grid flex-1 content-between gap-4">
                      <div className="grid gap-1">
                        <p className="text-2xl font-semibold tracking-tight tabular-nums">
                          {requiresPayment(tier) ? formatPrice(tier.monthlyPrice) : 'Free'}
                          {requiresPayment(tier) && <span className="text-sm font-normal text-muted-foreground"> / month</span>}
                        </p>
                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <BadgePercentIcon className="size-4" aria-hidden />
                          {discount > 0 ? `${discount}% off every order` : 'Member perks, no discount'}
                        </p>
                      </div>
                      <Button
                        variant={action === 'Upgrade' || action === 'Activate' ? 'default' : 'outline'}
                        disabled={busy || !(canActivate(membership, tier) || canRenew(membership, tier))}
                        onClick={() => choose(tier)}
                      >
                        {action}
                      </Button>
                    </CardContent>
                  </Card>
                </li>
              )
            })}
          </ul>
        )}
        <p className="text-sm text-muted-foreground">
          Plans run for one month from activation. Paid plans activate once your payment is confirmed. Renewing adds a month
          to your current plan; upgrading ends it and starts the new plan. Downgrades aren't possible while a plan is active.
        </p>
      </section>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{renewal ? 'Renew' : 'Activate'} {pending && titleCase(pending.name)}?</AlertDialogTitle>
            <AlertDialogDescription>
              {pending && renewal
                ? `You'll pay ${formatPrice(pending.monthlyPrice)} on the payment page to add one month to your plan${renewedUntil ? `, so it runs until ${formatDate(renewedUntil)}` : ''}. Your current plan stays active meanwhile.`
                : pending && paid
                ? `You'll pay ${formatPrice(pending.monthlyPrice)} for one month on the payment page. The plan activates once the payment is confirmed${membership?.status === 'ACTIVE' ? `, replacing your ${titleCase(membership.tierName)} plan` : ''}.`
                : `The plan starts now and runs for one month${membership?.status === 'ACTIVE' ? `, replacing your ${titleCase(membership.tierName)} plan` : ''}.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={() => void confirm()}>
              {paid && <CreditCardIcon data-icon="inline-start" aria-hidden />}
              {busy ? (paid ? 'Opening payment…' : 'Activating…') : paid ? 'Yes, continue to payment' : 'Yes, activate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
