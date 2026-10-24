import { useEffect, useState } from 'react'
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
import { MembershipCard } from '@/features/membership/components/MembershipCard'
import { membershipService } from '@/features/membership/service'
import type { Membership } from '@/features/membership/types'
import { errorMessage } from '@/lib/errorMessage'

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
  const [profile, setProfile] = useState<DashboardProfile | null>(null)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [membership, setMembership] = useState<Membership | null>(null)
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

  function retry() {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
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

  const activateMembership = (tierId: string) =>
    mutate(async () => setMembership(await membershipService.activate(tierId)))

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

          <Tabs defaultValue="profile" className="gap-4">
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
