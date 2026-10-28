import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowDownRightIcon, ArrowUpRightIcon } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { StockBadge } from '@/features/catalog/components/ProductBadges'
import { formatNumber, formatPrice } from '@/features/catalog/format'
import { LOW_STOCK_THRESHOLD, type Product } from '@/features/catalog/types'
import { orderService } from '@/features/orders/service'
import type { OrderDetail } from '@/features/orders/types'
import { RevenueChart } from '@/features/reports/components/RevenueChart'
import { buildSalesReport, change, lowStockProducts, reportRanges, type ReportRange } from '@/features/reports/report'
import { getAllActiveProducts } from '@/features/reports/service'
import { errorMessage } from '@/lib/errorMessage'
import { cn } from 'cn'

const LOW_STOCK_SHOWN = 8
const percent = new Intl.NumberFormat('en-GB', { style: 'percent', maximumFractionDigits: 0 })

function Change({ current, previous }: { current: number; previous: number }) {
  const value = change(current, previous)
  if (value === null) return <span>No sales in the previous period</span>
  const up = value >= 0
  const Icon = up ? ArrowUpRightIcon : ArrowDownRightIcon
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn('inline-flex items-center font-medium', up ? 'text-success' : 'text-destructive')}>
        <Icon className="size-3.5" aria-hidden />
        <span className="sr-only">{up ? 'Up' : 'Down'}</span>
        {percent.format(Math.abs(value))}
      </span>
      vs previous period
    </span>
  )
}

function StatTile({ label, value, hint }: { label: string; value: string; hint: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5 rounded-xl bg-card p-4 shadow-xs ring-1 ring-border">
      <span className="text-sm text-muted-foreground">{label}</span>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  )
}

export default function AdminReportsPage() {
  const [range, setRange] = useState<ReportRange>(30)
  const [orders, setOrders] = useState<OrderDetail[] | null>(null)
  const [products, setProducts] = useState<Product[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [productsError, setProductsError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    // One after the other: the backend's rate limit is shared by the whole server
    async function load() {
      try {
        const next = await orderService.getAllOrders()
        if (cancelled) return
        setOrders(next)
      } catch (err) {
        if (!cancelled) setError(errorMessage(err))
        return
      }
      try {
        const next = await getAllActiveProducts()
        if (!cancelled) setProducts(next)
      } catch (err) {
        if (!cancelled) setProductsError(errorMessage(err))
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function reload() {
    setError(null)
    setProductsError(null)
    setOrders(null)
    setProducts(null)
    setReloadKey((key) => key + 1)
  }

  const report = orders ? buildSalesReport(orders, range) : null
  const lowStock = products ? lowStockProducts(products) : []

  return (
    <main className="mx-auto grid w-full max-w-7xl content-start gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-xl font-semibold tracking-tight">Reports</h1>
          <p className="text-sm text-muted-foreground">Sales by order date, counting what Midtrans charged.</p>
        </div>
        <Tabs value={range} onValueChange={(value) => setRange(value as ReportRange)}>
          <TabsList>
            {reportRanges.map(({ value, label }) => (
              <TabsTrigger key={value} value={value}>{label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </header>

      {error ? (
        <Card className="ring-destructive/40">
          <CardContent className="flex items-center justify-between gap-3 text-destructive">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={reload}>Retry</Button>
          </CardContent>
        </Card>
      ) : !report ? (
        <div className="grid gap-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-xl bg-card" />)}
          </div>
          <Skeleton className="h-80 rounded-xl bg-card" />
        </div>
      ) : (
        <>
          <section aria-label="Sales summary" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatTile
              label="Revenue"
              value={formatPrice(report.totals.revenue)}
              hint={<Change current={report.totals.revenue} previous={report.previous.revenue} />}
            />
            <StatTile
              label="Paid orders"
              value={formatNumber(report.totals.soldOrders)}
              hint={<Change current={report.totals.soldOrders} previous={report.previous.soldOrders} />}
            />
            <StatTile
              label="Average order"
              value={report.totals.averageOrder === null ? '—' : formatPrice(Math.round(report.totals.averageOrder))}
              hint="Revenue per paid order"
            />
            <StatTile
              label="Orders placed"
              value={formatNumber(report.totals.placedOrders)}
              hint={`${formatNumber(report.totals.pendingOrders)} awaiting payment · ${formatNumber(report.totals.cancelledOrders)} cancelled`}
            />
          </section>

          <Card>
            <CardHeader>
              <CardTitle>Daily revenue</CardTitle>
              <CardDescription>Paid orders per day over the last {range} days.</CardDescription>
            </CardHeader>
            <CardContent>
              <RevenueChart days={report.days} />
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="gap-0 pb-0">
              <CardHeader className="pb-4">
                <CardTitle>Top products</CardTitle>
                <CardDescription>Most units sold in paid orders.</CardDescription>
              </CardHeader>
              {report.topProducts.length === 0 ? (
                <p className="border-t p-8 text-center text-sm text-muted-foreground">No sales in this period.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Sold</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.topProducts.map((product) => (
                      <TableRow key={product.productId}>
                        <TableCell className="whitespace-normal">
                          <div className="grid">
                            <span className="font-medium [overflow-wrap:anywhere]">{product.name}</span>
                            <span className="font-mono text-xs text-muted-foreground">{product.sku}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{formatNumber(product.quantity)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatPrice(product.revenue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>

            <Card className="gap-0 pb-0">
              <CardHeader className="pb-4">
                <CardTitle>Low stock</CardTitle>
                <CardDescription>Active products with {LOW_STOCK_THRESHOLD} or fewer left.</CardDescription>
              </CardHeader>
              {productsError ? (
                <div className="flex items-center justify-between gap-3 border-t p-4 text-sm text-destructive">
                  <p>{productsError}</p>
                  <Button variant="outline" size="sm" onClick={reload}>Retry</Button>
                </div>
              ) : !products ? (
                <div className="border-t p-4"><Skeleton className="h-40 rounded-lg" /></div>
              ) : lowStock.length === 0 ? (
                <p className="border-t p-8 text-center text-sm text-muted-foreground">Every active product is well stocked.</p>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead className="text-right">Stock</TableHead>
                        <TableHead className="hidden sm:table-cell"><span className="sr-only">Level</span></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lowStock.slice(0, LOW_STOCK_SHOWN).map((product) => (
                        <TableRow key={product.id}>
                          <TableCell className="whitespace-normal">
                            <div className="grid">
                              <span className="font-medium [overflow-wrap:anywhere]">{product.name}</span>
                              <span className="font-mono text-xs text-muted-foreground">{product.sku}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{formatNumber(product.stock)}</TableCell>
                          <TableCell className="hidden sm:table-cell"><StockBadge product={product} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
                    <span>
                      {lowStock.length > LOW_STOCK_SHOWN
                        ? `${formatNumber(lowStock.length - LOW_STOCK_SHOWN)} more not shown`
                        : `${formatNumber(lowStock.length)} ${lowStock.length === 1 ? 'product' : 'products'}`}
                    </span>
                    <Link to="/admin/catalog" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>Manage stock</Link>
                  </div>
                </>
              )}
            </Card>
          </div>
        </>
      )}
    </main>
  )
}
