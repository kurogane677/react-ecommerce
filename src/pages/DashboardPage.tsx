import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { CalendarIcon, CrownIcon, LogOutIcon, MailCheckIcon, MapPinIcon, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/features/auth/AuthContext'
import { AddressList } from '@/features/dashboard/components/AddressList'
import { ProfileCard } from '@/features/dashboard/components/ProfileCard'
import { SecurityCard } from '@/features/dashboard/components/SecurityCard'
import { dashboardService } from '@/features/dashboard/service'
import type { Address, AddressPayload, ChangePasswordPayload, DashboardProfile, ProfileUpdatePayload } from '@/features/dashboard/types'
import { pendingCheckout } from '@/features/membership/checkout'
import { MembershipCard } from '@/features/membership/components/MembershipCard'
import { membershipPaymentService } from '@/features/membership/paymentService'
import { membershipService } from '@/features/membership/service'
import { canRenew, requiresPayment, type Membership, type MembershipTier } from '@/features/membership/types'
import { errorMessage } from '@/lib/errorMessage'
import { openPaymentTab } from '@/services/paymentTab'

function StatCard({ title, value, icon: Icon }: { title: string; value: string; icon: LucideIcon }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription className="flex items-center gap-2">
          <Icon className="size-4" /> {title}
        </CardDescription>
        <CardTitle className="text-xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  )
}

const TABS = ['profile', 'addresses', 'membership', 'security']

function DashboardSkeleton() {
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  )
}

export default function DashboardPage() {
  const { logout, logoutAll, endSession } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<DashboardProfile | null>(null)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [membership, setMembership] = useState<Membership | null>(null)
  // Loaded on their own so a failing tier list only affects the Membership tab; null = loading
  const [tiers, setTiers] = useState<MembershipTier[] | null>(null)
  const [tiersError, setTiersError] = useState<string | null>(null)
  const [tiersKey, setTiersKey] = useState(0)
  // The open tab lives in the URL so the payment finish page can link back to ?tab=membership
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.includes(searchParams.get('tab') ?? '') ? searchParams.get('tab')! : 'profile'
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([dashboardService.getProfile(), dashboardService.getAddresses(), membershipService.getMembership()])
      .then(([nextProfile, nextAddresses, nextMembership]) => {
        if (cancelled) return
        setProfile(nextProfile)
        setAddresses(nextAddresses)
        setMembership(nextMembership)
      })
      .catch((err) => !cancelled && setError(errorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  useEffect(() => {
    let cancelled = false
    membershipService
      .getTiers()
      .then((next) => !cancelled && setTiers(next))
      .catch((err) => !cancelled && setTiersError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [tiersKey])

  function retry() {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function retryTiers() {
    setTiers(null)
    setTiersError(null)
    setTiersKey((key) => key + 1)
  }

  // Resolves to whether the action succeeded; failures are shown in the error banner
  async function mutate(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      return true
    } catch (err) {
      setError(errorMessage(err))
      return false
    } finally {
      setBusy(false)
    }
  }

  const saveProfile = (payload: ProfileUpdatePayload) =>
    mutate(async () => setProfile(await dashboardService.updateProfile(payload)))

  // Create/update refetch the list because setting a default address changes the others
  const createAddress = (payload: AddressPayload) =>
    mutate(async () => {
      await dashboardService.createAddress(payload)
      setAddresses(await dashboardService.getAddresses())
    })

  const updateAddress = (id: string, payload: AddressPayload) =>
    mutate(async () => {
      await dashboardService.updateAddress(id, payload)
      setAddresses(await dashboardService.getAddresses())
    })

  const changePassword = (payload: ChangePasswordPayload) =>
    mutate(() => dashboardService.changePassword(payload))

  // Paid tiers: the backend creates the payment and activates (or, for the active tier, extends)
  // the membership from the payment webhook, so Midtrans opens in a new tab while the finish page
  // waits here. Free tiers activate directly.
  const activateMembership = (tier: MembershipTier) => {
    // Opened before any await, or the browser blocks it
    const tab = requiresPayment(tier) ? openPaymentTab() : null
    return mutate(async () => {
      if (!tab) {
        setMembership(await membershipService.activate(tier.id))
        return
      }
      try {
        const renewal = canRenew(membership, tier)
        const payment = renewal
          ? await membershipPaymentService.renew(tier.id)
          : await membershipPaymentService.createPayment(tier.id)
        if (!payment.redirectUrl) throw new Error("The payment page couldn't be opened. Please try again.")
        pendingCheckout.set({
          paymentId: payment.paymentId,
          tierName: tier.name,
          rank: tier.rank,
          redirectUrl: payment.redirectUrl,
          ...(renewal && membership?.expiresAt && { renewedFrom: membership.expiresAt }),
        })
        if (tab.open(payment.redirectUrl)) navigate(`/payment/finish?order_id=${payment.paymentId}`)
        else window.location.assign(payment.redirectUrl)
      } catch (err) {
        tab.close()
        throw err
      }
    })
  }

  // Refetched because suspend answers 204 without the updated membership
  const suspendMembership = () =>
    mutate(async () => {
      await membershipService.suspend()
      setMembership(await membershipService.getMembership())
    })

  // Both end the session; RequireAuth then redirects to /login
  const logoutEverywhere = () => mutate(logoutAll)

  const deleteAccount = () =>
    mutate(async () => {
      await dashboardService.deleteAccount()
      endSession()
    })

  const deleteAddress = (id: string) =>
    mutate(async () => {
      await dashboardService.deleteAddress(id)
      setAddresses((current) => current.filter((address) => address.id !== id))
    })

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            {profile ? `Welcome back, ${profile.fullName.split(' ')[0]}` : 'Dashboard'}
          </h1>
          <p className="text-muted-foreground">Manage your profile, addresses, membership and account security.</p>
        </div>
        <Button variant="outline" onClick={() => void logout()}>
          <LogOutIcon data-icon="inline-start" /> Log out
        </Button>
      </header>

      {error && (
        <Card className="ring-destructive/40">
          <CardContent className="flex items-center justify-between gap-3 text-destructive">
            <p>{error}</p>
            {!profile && <Button variant="outline" size="sm" onClick={retry}>Retry</Button>}
          </CardContent>
        </Card>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : profile && (
        <>
          <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard title="Saved addresses" value={String(addresses.length)} icon={MapPinIcon} />
            <StatCard
              title="Membership"
              value={membership?.status === 'ACTIVE' ? membership.tierName.charAt(0) + membership.tierName.slice(1).toLowerCase() : 'None active'}
              icon={CrownIcon}
            />
            <StatCard title="Email status" value={profile.emailVerified ? 'Verified' : 'Unverified'} icon={MailCheckIcon} />
            <StatCard
              title="Member since"
              value={new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
              icon={CalendarIcon}
            />
          </section>

          <Tabs
            value={tab}
            onValueChange={(value) => setSearchParams(value === 'profile' ? {} : { tab: String(value) }, { replace: true })}
            className="gap-4"
          >
            <TabsList>
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="addresses">Addresses</TabsTrigger>
              <TabsTrigger value="membership">Membership</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
            </TabsList>
            <TabsContent value="profile">
              <ProfileCard profile={profile} busy={busy} onSave={saveProfile} />
            </TabsContent>
            <TabsContent value="addresses">
              <AddressList
                addresses={addresses}
                busy={busy}
                onCreate={createAddress}
                onUpdate={updateAddress}
                onDelete={deleteAddress}
              />
            </TabsContent>
            <TabsContent value="membership">
              <MembershipCard
                membership={membership}
                tiers={tiers}
                tiersError={tiersError}
                onRetryTiers={retryTiers}
                busy={busy}
                onActivate={activateMembership}
                onSuspend={suspendMembership}
              />
            </TabsContent>
            <TabsContent value="security">
              <SecurityCard
                busy={busy}
                onChangePassword={changePassword}
                onLogoutAll={logoutEverywhere}
                onDeleteAccount={deleteAccount}
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </main>
  )
}
