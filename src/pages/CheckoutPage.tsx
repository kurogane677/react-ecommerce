import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { CircleCheckIcon, LockIcon, PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
import { useCart } from '@/features/cart/CartContext'
import { exceedsStock } from '@/features/cart/types'
import { formatPrice } from '@/features/catalog/format'
import { chargedSubtotal, chargedTotal } from '@/features/checkout/charge'
import { pendingOrder } from '@/features/checkout/pendingOrder'
import { checkoutService } from '@/features/checkout/service'
import type { Order } from '@/features/checkout/types'
import { AddressForm } from '@/features/dashboard/components/AddressForm'
import { dashboardService } from '@/features/dashboard/service'
import type { Address, AddressPayload } from '@/features/dashboard/types'
import { errorMessage } from '@/lib/errorMessage'
import { cn } from 'cn'

type Step = 'idle' | 'placing' | 'paying'

function formatAddress(address: Address) {
  return [address.line1, address.line2, address.city, [address.state, address.postalCode].filter(Boolean).join(' '), address.country]
    .filter(Boolean)
    .join(', ')
}

export default function CheckoutPage() {
  const { cart, markCheckedOut } = useCart()
  const [addresses, setAddresses] = useState<Address[] | null>(null)
  const [addressError, setAddressError] = useState<string | null>(null)
  const [addressReload, setAddressReload] = useState(0)
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [addingAddress, setAddingAddress] = useState(false)
  const [savingAddress, setSavingAddress] = useState(false)
  // A new key per address: reusing a key with a different request is rejected (409), while a
  // retry of the same request returns the order that was already created
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
  // Set once the order exists; the cart is empty from then on, so the page shows the order instead
  const [order, setOrder] = useState<Order | null>(null)
  const [step, setStep] = useState<Step>('idle')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    dashboardService
      .getAddresses()
      .then((next) => !cancelled && setAddresses(next))
      .catch((err) => !cancelled && setAddressError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [addressReload])

  const selectedId = chosenId ?? addresses?.find((address) => address.isDefault)?.id ?? addresses?.[0]?.id ?? null

  function chooseAddress(id: string) {
    if (id === selectedId) return
    setChosenId(id)
    setIdempotencyKey(crypto.randomUUID())
  }

  async function addAddress(payload: AddressPayload) {
    setSavingAddress(true)
    setError(null)
    try {
      const created = await dashboardService.createAddress(payload)
      setAddresses((current) => [...(current ?? []).map((address) => (created.isDefault ? { ...address, isDefault: false } : address)), created])
      chooseAddress(created.id)
      setAddingAddress(false)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSavingAddress(false)
    }
  }

  // Places the order once, then sends the buyer to Midtrans, which returns to the finish page;
  // a failed payment start can be retried without ordering again
  async function placeOrderAndPay() {
    if (!selectedId && !order) return
    setError(null)
    let placed = order
    try {
      if (!placed) {
        setStep('placing')
        placed = await checkoutService.placeOrder(selectedId!, idempotencyKey)
        setOrder(placed)
        pendingOrder.set(placed)
        markCheckedOut()
      }
      setStep('paying')
      const payment = await checkoutService.startPayment(placed.id)
      if (!payment.redirectUrl) throw new Error("The payment page couldn't be opened. Please try again.")
      window.location.assign(payment.redirectUrl)
    } catch (err) {
      setError(errorMessage(err))
      setStep('idle')
    }
  }

  if (!order && cart && (cart.items.length === 0 || cart.items.some(exceedsStock))) return <Navigate to="/cart" replace />

  const lines = order
    ? order.items.map((item) => ({ id: item.id, name: item.productName, quantity: item.quantity, subtotal: chargedSubtotal(item) }))
    : (cart?.items ?? []).map((line) => ({ id: line.id, name: line.productName, quantity: line.quantity, subtotal: chargedSubtotal(line) }))
  const total = chargedTotal(order ? order.items : (cart?.items ?? []))

  let actionLabel = order ? 'Try payment again' : 'Place order and pay'
  if (step === 'placing') actionLabel = 'Placing order…'
  else if (step === 'paying') actionLabel = 'Opening payment…'

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-8 px-4 pt-8 pb-20 sm:px-6 lg:px-8 lg:pt-12">
      <header className="grid gap-1">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Checkout</h1>
        <p className="text-sm text-muted-foreground">Choose where to ship, then pay securely with Midtrans.</p>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="grid gap-6">
          {order && (
            <Card className="ring-success/40">
              <CardContent className="flex gap-3">
                <CircleCheckIcon className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
                <div className="grid gap-1 text-sm">
                  <p className="font-medium">Order placed</p>
                  <p className="text-muted-foreground">
                    Your items are reserved, but the payment page didn't open. Try again to finish paying for this order.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <section aria-labelledby="shipping-heading" className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 id="shipping-heading" className="text-lg font-semibold tracking-tight">Shipping address</h2>
              {!order && addresses && addresses.length > 0 && !addingAddress && (
                <Button variant="ghost" size="sm" onClick={() => setAddingAddress(true)}>
                  <PlusIcon data-icon="inline-start" aria-hidden /> New address
                </Button>
              )}
            </div>

            {addressError ? (
              <Card className="ring-destructive/40">
                <CardContent className="flex flex-wrap items-center justify-between gap-3 text-destructive">
                  <p>{addressError}</p>
                  <Button variant="outline" size="sm" onClick={() => { setAddressError(null); setAddressReload((key) => key + 1) }}>Retry</Button>
                </CardContent>
              </Card>
            ) : !addresses ? (
              <Skeleton className="h-24 rounded-xl" />
            ) : order ? (
              <p className="rounded-xl p-4 text-sm ring-1 ring-border">
                {formatAddress(addresses.find((address) => address.id === order.shippingAddressId) ?? addresses[0])}
              </p>
            ) : (
              <>
                {addresses.length > 0 && (
                  <RadioGroup
                    aria-labelledby="shipping-heading"
                    value={selectedId ?? ''}
                    onValueChange={(value) => chooseAddress(String(value))}
                    className="gap-2"
                  >
                    {addresses.map((address) => (
                      <label
                        key={address.id}
                        className={cn(
                          'flex cursor-pointer items-start gap-3 rounded-xl p-4 ring-1 ring-border transition-shadow hover:ring-foreground/30',
                          selectedId === address.id && 'ring-2 ring-foreground hover:ring-foreground',
                        )}
                      >
                        <RadioGroupItem value={address.id} className="mt-0.5" />
                        <span className="grid gap-0.5 text-sm">
                          <span className="font-medium">
                            {address.label || 'Address'}
                            {address.isDefault && <span className="ml-2 text-xs font-normal text-muted-foreground">Default</span>}
                          </span>
                          <span className="text-muted-foreground">{formatAddress(address)}</span>
                        </span>
                      </label>
                    ))}
                  </RadioGroup>
                )}
                {(addingAddress || addresses.length === 0) && (
                  <Card>
                    <CardContent className="grid gap-3">
                      {addresses.length === 0 && <p className="text-sm text-muted-foreground">Add an address to ship your order to.</p>}
                      <AddressForm
                        busy={savingAddress}
                        onSubmit={(payload) => void addAddress(payload)}
                        onCancel={() => setAddingAddress(false)}
                      />
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </section>
        </div>

        <aside aria-label="Order summary" className="grid gap-4 rounded-xl bg-muted p-6 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold tracking-tight">Order summary</h2>
          {!cart && !order ? (
            <Skeleton className="h-24 rounded-lg" />
          ) : (
            <ul className="grid gap-2 text-sm">
              {lines.map((line) => (
                <li key={line.id} className="flex justify-between gap-3">
                  <span className="min-w-0 text-muted-foreground">
                    <span className="line-clamp-2">{line.name}</span>
                    <span className="text-xs">Qty {line.quantity}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">{formatPrice(line.subtotal)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex justify-between gap-3 border-t border-foreground/10 pt-3 text-base font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{formatPrice(total)}</span>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button
            className="h-11 rounded-full"
            disabled={step !== 'idle' || (!order && (!selectedId || !cart || addingAddress))}
            onClick={() => void placeOrderAndPay()}
          >
            <LockIcon data-icon="inline-start" aria-hidden /> {actionLabel}
          </Button>
          <p className="text-xs text-muted-foreground">
            Placing the order reserves the stock. You'll pay on Midtrans' secure page and come back here when you're done.
          </p>
          {!order && (
            <Link to="/cart" className="text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Back to cart
            </Link>
          )}
        </aside>
      </div>
    </main>
  )
}
