import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { UserProfile } from '@/features/auth/types'
import { formatDate, formatPrice } from '@/features/catalog/format'
import { chargedTotal } from '@/features/checkout/charge'
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge'
import { orderService } from '@/features/orders/service'
import { matchesFilter, orderFilters, orderNumber, type OrderDetail, type OrderFilter } from '@/features/orders/types'
import { roleService } from '@/features/roles/service'
import { errorMessage } from '@/lib/errorMessage'

export default function AdminOrdersPage() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<OrderDetail[] | null>(null)
  // Orders only carry a userId; the user list puts a name to it (optional, so its failure is ignored)
  const [users, setUsers] = useState<Map<string, UserProfile>>(new Map())
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [filter, setFilter] = useState<OrderFilter>('all')

  useEffect(() => {
    let cancelled = false
    // One after the other: the backend's rate limit is shared by the whole server
    orderService
      .getAllOrders()
      .then(async (next) => {
        if (cancelled) return
        setOrders(next)
        const list = await roleService.listUsers().catch(() => [])
        if (!cancelled) setUsers(new Map(list.map((user) => [user.id, user])))
      })
      .catch((err) => !cancelled && setError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const shown = orders?.filter((order) => matchesFilter(order, filter)) ?? []

  return (
    <main className="mx-auto grid w-full max-w-7xl content-start gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="grid gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Orders</h1>
        <p className="text-sm text-muted-foreground">Every customer order, newest first.</p>
      </header>

      {error ? (
        <Card className="ring-destructive/40">
          <CardContent className="flex items-center justify-between gap-3 text-destructive">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={() => { setError(null); setReloadKey((key) => key + 1) }}>Retry</Button>
          </CardContent>
        </Card>
      ) : !orders ? (
        <Skeleton className="h-96 rounded-xl bg-card" />
      ) : (
        <Card className="gap-0 py-0">
          <div className="border-b p-4">
            <Tabs value={filter} onValueChange={(value) => setFilter(value as OrderFilter)}>
              <TabsList className="max-w-full overflow-x-auto">
                {orderFilters.map(({ value, label }) => (
                  <TabsTrigger key={value} value={value}>
                    {label}{' '}
                    <span className="text-xs text-muted-foreground tabular-nums">{orders.filter((order) => matchesFilter(order, value)).length}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          {shown.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No orders here.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((order) => {
                  const customer = users.get(order.userId)
                  return (
                    <TableRow key={order.id} className="cursor-pointer" onClick={() => navigate(`/orders/${order.id}`)}>
                      <TableCell>
                        {/* The row is clickable; the link keeps it reachable by keyboard */}
                        <Link
                          to={`/orders/${order.id}`}
                          className="font-mono text-xs font-medium underline-offset-4 hover:underline"
                          onClick={(event) => event.stopPropagation()}
                        >
                          {orderNumber(order.id)}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                      <TableCell>
                        {customer ? (
                          <div className="grid">
                            <span className="font-medium">{customer.fullName}</span>
                            <span className="text-xs text-muted-foreground">{customer.email}</span>
                          </div>
                        ) : (
                          <span className="font-mono text-xs text-muted-foreground">{order.userId.slice(0, 8)}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatPrice(chargedTotal(order.items))}</TableCell>
                      <TableCell><OrderStatusBadge status={order.status} /></TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      )}
    </main>
  )
}
