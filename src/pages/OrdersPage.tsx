import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ReceiptTextIcon } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDate, formatPrice } from '@/features/catalog/format'
import { chargedTotal } from '@/features/checkout/charge'
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge'
import { orderService } from '@/features/orders/service'
import { matchesFilter, orderFilters, orderNumber, type OrderDetail, type OrderFilter } from '@/features/orders/types'
import { usePayOrder } from '@/features/orders/usePayOrder'
import { errorMessage } from '@/lib/errorMessage'
import { cn } from 'cn'

function itemSummary(order: OrderDetail) {
  const [first, ...rest] = order.items
  if (!first) return 'No items'
  const name = `${first.quantity} × ${first.productName}`
  return rest.length ? `${name} and ${rest.length} more ${rest.length === 1 ? 'item' : 'items'}` : name
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderDetail[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [filter, setFilter] = useState<OrderFilter>('all')
  const { pay, payingId, error: payError } = usePayOrder()

  useEffect(() => {
    let cancelled = false
    orderService
      .getOrders()
      .then((next) => !cancelled && setOrders(next))
      .catch((err) => !cancelled && setError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function retry() {
    setError(null)
    setReloadKey((key) => key + 1)
  }

  const shown = orders?.filter((order) => matchesFilter(order, filter)) ?? []

  return (
    <main className="mx-auto grid w-full max-w-4xl content-start gap-6 px-4 pt-8 pb-20 sm:px-6 lg:px-8 lg:pt-12">
      <header className="grid gap-1">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Orders</h1>
        <p className="text-sm text-muted-foreground">Track your purchases and finish paying for open orders.</p>
      </header>

      {error ? (
        <Card className="ring-destructive/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 text-destructive">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={retry}>Retry</Button>
          </CardContent>
        </Card>
      ) : !orders ? (
        <div className="grid gap-3" aria-busy>
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="grid justify-items-center gap-3 py-20 text-center">
          <ReceiptTextIcon className="size-10 text-muted-foreground" strokeWidth={1.25} aria-hidden />
          <h2 className="text-2xl font-semibold tracking-tight">No orders yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">Orders you place at checkout show up here.</p>
          <Link to="/catalog" className={cn(buttonVariants({ className: 'mt-2 h-10 rounded-full px-5' }))}>Browse the catalog</Link>
        </div>
      ) : (
        <>
          <Tabs value={filter} onValueChange={(value) => setFilter(value as OrderFilter)}>
            <TabsList className="max-w-full overflow-x-auto">
              {orderFilters.map(({ value, label }) => {
                const count = orders.filter((order) => matchesFilter(order, value)).length
                return (
                  <TabsTrigger key={value} value={value}>
                    {label} <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
                  </TabsTrigger>
                )
              })}
            </TabsList>
          </Tabs>

          {shown.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No orders here.</p>
          ) : (
            <ul className="grid gap-3" aria-label="Orders">
              {shown.map((order) => (
                <li key={order.id}>
                  <Card size="sm" className="shadow-none transition-shadow hover:ring-foreground/20">
                    <CardContent className="grid gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <h2 className="font-medium">
                            <Link to={`/orders/${order.id}`} className="underline-offset-4 hover:underline">
                              Order <span className="font-mono">{orderNumber(order.id)}</span>
                            </Link>
                          </h2>
                          <span className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</span>
                        </div>
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <div className="grid min-w-0 gap-0.5 text-sm">
                          <p className="truncate text-muted-foreground">{itemSummary(order)}</p>
                          <p className="font-semibold tabular-nums">{formatPrice(chargedTotal(order.items))}</p>
                        </div>
                        <div className="flex gap-2">
                          <Link to={`/orders/${order.id}`} className={cn(buttonVariants({ variant: 'outline', className: 'rounded-full px-3.5' }))}>
                            View details
                          </Link>
                          {order.status === 'PENDING' && (
                            <Button className="rounded-full px-3.5" disabled={payingId !== null} onClick={() => void pay(order.id)}>
                              {payingId === order.id ? 'Opening payment…' : 'Pay now'}
                            </Button>
                          )}
                        </div>
                      </div>
                      {payError?.orderId === order.id && <p role="alert" className="text-sm text-destructive">{payError.message}</p>}
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  )
}
