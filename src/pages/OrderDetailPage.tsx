import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeftIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/features/auth/AuthContext'
import { formatDate, formatPrice } from '@/features/catalog/format'
import { chargedSubtotal, chargedTotal } from '@/features/checkout/charge'
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge'
import { orderService } from '@/features/orders/service'
import { formatAddress, orderNumber, statusLabels, type OrderDetail } from '@/features/orders/types'
import { usePayOrder } from '@/features/orders/usePayOrder'
import { errorMessage } from '@/lib/errorMessage'

const dateTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

// Reachable by the owner and by admins (from the admin order list)
export default function OrderDetailPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const { pay, payingId, error: payError } = usePayOrder()

  useEffect(() => {
    let cancelled = false
    orderService
      .getOrder(id)
      .then((next) => !cancelled && setOrder(next))
      .catch((err) => !cancelled && setError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [id, reloadKey])

  // Only the buyer pays; an admin viewing someone else's order just sees it
  const isOwner = order?.userId === user?.id
  const backTo = order && !isOwner ? '/admin/orders' : '/orders'

  return (
    <main className="mx-auto grid w-full max-w-4xl content-start gap-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Link to={backTo} className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" aria-hidden /> All orders
      </Link>

      {error ? (
        <Card className="ring-destructive/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 text-destructive">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={() => { setError(null); setReloadKey((key) => key + 1) }}>Retry</Button>
          </CardContent>
        </Card>
      ) : !order ? (
        <div className="grid gap-4" aria-busy>
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      ) : (
        <>
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-1">
              <h1 className="text-3xl font-semibold tracking-tight">
                Order <span className="font-mono text-2xl">{orderNumber(order.id)}</span>
              </h1>
              <p className="text-sm text-muted-foreground">Placed {dateTime(order.createdAt)}</p>
            </div>
            <OrderStatusBadge status={order.status} />
          </header>

          {order.status === 'PENDING' && isOwner && (
            <Card className="ring-warning/40">
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm">This order is reserved for you until it's paid or the payment expires.</p>
                <Button className="h-10 rounded-full px-5" disabled={payingId !== null} onClick={() => void pay(order.id)}>
                  {payingId ? 'Opening payment…' : 'Pay now'}
                </Button>
                {payError && <p role="alert" className="w-full text-sm text-destructive">{payError.message}</p>}
              </CardContent>
            </Card>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-[1fr_18rem]">
            <Card>
              <CardHeader>
                <CardTitle>Items</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <ul className="grid gap-3">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-4 text-sm">
                      <div className="grid min-w-0 gap-0.5">
                        <span className="font-medium">{item.productName || 'Product no longer available'}</span>
                        <span className="text-muted-foreground">
                          {item.quantity} × {formatPrice(Math.round(item.unitPrice))}
                          {item.sku && <span className="ml-2 font-mono text-xs">{item.sku}</span>}
                        </span>
                      </div>
                      <span className="shrink-0 tabular-nums">{formatPrice(chargedSubtotal(item))}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-between gap-3 border-t pt-3 text-base font-semibold">
                  <span>Total</span>
                  <span className="tabular-nums">{formatPrice(chargedTotal(order.items))}</span>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6">
              <Card size="sm">
                <CardHeader>
                  <CardTitle>Shipping to</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {order.shippingAddress ? (
                    <>
                      {order.shippingAddress.label && <p className="font-medium text-foreground">{order.shippingAddress.label}</p>}
                      <p>{formatAddress(order.shippingAddress)}</p>
                    </>
                  ) : (
                    <p>No shipping address</p>
                  )}
                </CardContent>
              </Card>

              <Card size="sm">
                <CardHeader>
                  <CardTitle>Payment</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2 text-sm">
                  {order.payments.length === 0 ? (
                    <p className="text-muted-foreground">No payment started yet.</p>
                  ) : (
                    order.payments.map((payment) => (
                      <dl key={payment.id} className="grid gap-1">
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Status</dt>
                          <dd>{statusLabels[payment.status] ?? payment.status}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Method</dt>
                          <dd className="capitalize">{payment.method.replace(/_/g, ' ')}</dd>
                        </div>
                        {payment.paidAt && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-muted-foreground">Paid on</dt>
                            <dd>{formatDate(payment.paidAt)}</dd>
                          </div>
                        )}
                      </dl>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </main>
  )
}
