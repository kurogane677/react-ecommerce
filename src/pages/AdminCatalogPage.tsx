import { useEffect, useState } from 'react'
import { AlertTriangleIcon, ChevronLeftIcon, ChevronRightIcon, CircleCheckIcon, PackageIcon, PackageXIcon, PlusIcon, type LucideIcon } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CatalogToolbar } from '@/features/catalog/components/CatalogToolbar'
import { ProductFormDialog } from '@/features/catalog/components/ProductFormDialog'
import { ProductTable } from '@/features/catalog/components/ProductTable'
import { defaultFilters, filterProducts, type CatalogFilters } from '@/features/catalog/filters'
import { formatNumber } from '@/features/catalog/format'
import { catalogService } from '@/features/catalog/service'
import { stockLevel, toPayload, type Product, type ProductPayload, type ProductStatus, type StockLevel } from '@/features/catalog/types'
import { errorMessage } from '@/lib/errorMessage'
import { cn } from 'cn'

const PAGE_SIZE = 10

interface StatCardProps {
  label: string
  value: number
  hint: string
  icon: LucideIcon
  tone: string
  selected?: boolean
  onClick?: () => void
}

function StatCard({ label, value, hint, icon: Icon, tone, selected, onClick }: StatCardProps) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className={cn('grid size-8 place-items-center rounded-lg', tone)}><Icon className="size-4" /></span>
      </div>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">{formatNumber(value)}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </>
  )
  const base = 'grid gap-1.5 rounded-xl bg-card p-4 text-left shadow-xs ring-1 ring-border'
  if (!onClick) return <div className={base}>{body}</div>
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(base, 'transition-shadow outline-none hover:ring-ring/60 focus-visible:ring-2 focus-visible:ring-ring', selected && 'ring-2 ring-foreground')}
    >
      {body}
    </button>
  )
}

function CatalogSkeleton() {
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-xl bg-card" />)}
      </div>
      <Skeleton className="h-[28rem] rounded-xl bg-card" />
    </div>
  )
}

export default function AdminCatalogPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [filters, setFilters] = useState<CatalogFilters>(defaultFilters)
  const [page, setPage] = useState(1)
  // undefined = dialog closed, null = adding a new product
  const [editing, setEditing] = useState<Product | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<Product | null>(null)

  useEffect(() => {
    let cancelled = false
    catalogService
      .getProducts()
      .then((next) => !cancelled && setProducts(next))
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

  function changeFilters(next: CatalogFilters) {
    setFilters(next)
    setPage(1)
  }

  const toggleStockFilter = (stock: StockLevel) =>
    changeFilters({ ...filters, stock: filters.stock === stock ? 'all' : stock })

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

  const replace = (product: Product) =>
    setProducts((current) => current.map((item) => (item.id === product.id ? product : item)))

  async function saveProduct(payload: ProductPayload) {
    const target = editing
    const ok = await mutate(async () => {
      if (target) replace(await catalogService.updateProduct(target.id, payload))
      else {
        const created = await catalogService.createProduct(payload)
        setProducts((current) => [created, ...current])
      }
    })
    if (ok) setEditing(undefined)
    return ok
  }

  const setStatus = (product: Product, status: ProductStatus) =>
    void mutate(async () => replace(await catalogService.updateProduct(product.id, { ...toPayload(product), status })))

  async function confirmDelete() {
    const target = deleting
    if (!target) return
    const ok = await mutate(async () => {
      await catalogService.deleteProduct(target.id)
      setProducts((current) => current.filter((item) => item.id !== target.id))
    })
    if (ok) setDeleting(null)
  }

  const levels = products.map(stockLevel)
  const lowCount = levels.filter((level) => level === 'low-stock').length
  const outCount = levels.filter((level) => level === 'out-of-stock').length
  const activeCount = products.filter((product) => product.status === 'active').length

  const filtered = filterProducts(products, filters)
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const rangeStart = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-xl font-semibold tracking-tight">Catalog</h1>
          <p className="text-sm text-muted-foreground">Manage products, pricing and inventory levels.</p>
        </div>
        <Button className="h-9 px-3" onClick={() => setEditing(null)} disabled={loading}>
          <PlusIcon data-icon="inline-start" /> Add product
        </Button>
      </header>

      {error && (
        <Card className="ring-destructive/40">
          <CardContent className="flex items-center justify-between gap-3 text-destructive">
            <p>{error}</p>
            {products.length === 0 && <Button variant="outline" size="sm" onClick={retry}>Retry</Button>}
          </CardContent>
        </Card>
      )}

      {loading ? (
        <CatalogSkeleton />
      ) : (
        <>
          <section aria-label="Catalog summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard label="Total products" value={products.length} hint="Across all categories" icon={PackageIcon} tone="bg-muted text-foreground" />
            <StatCard label="Active" value={activeCount} hint="Visible in the storefront" icon={CircleCheckIcon} tone="bg-success/10 text-success" />
            <StatCard
              label="Low stock"
              value={lowCount}
              hint={filters.stock === 'low-stock' ? 'Filtering table · click to clear' : 'At or below threshold'}
              icon={AlertTriangleIcon}
              tone="bg-warning/10 text-warning"
              selected={filters.stock === 'low-stock'}
              onClick={() => toggleStockFilter('low-stock')}
            />
            <StatCard
              label="Out of stock"
              value={outCount}
              hint={filters.stock === 'out-of-stock' ? 'Filtering table · click to clear' : 'Needs restocking'}
              icon={PackageXIcon}
              tone="bg-destructive/10 text-destructive"
              selected={filters.stock === 'out-of-stock'}
              onClick={() => toggleStockFilter('out-of-stock')}
            />
          </section>

          <Card className="gap-0 py-0">
            <div className="border-b p-4">
              <CatalogToolbar filters={filters} onChange={changeFilters} />
            </div>
            <ProductTable
              products={pageItems}
              busy={busy}
              onEdit={setEditing}
              onSetStatus={setStatus}
              onDelete={setDeleting}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                {filtered.length === 0
                  ? 'No results'
                  : `Showing ${rangeStart}–${rangeStart + pageItems.length - 1} of ${filtered.length} products`}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Page {currentPage} of {pageCount}</span>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Previous page"
                  disabled={currentPage <= 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  <ChevronLeftIcon />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Next page"
                  disabled={currentPage >= pageCount}
                  onClick={() => setPage(currentPage + 1)}
                >
                  <ChevronRightIcon />
                </Button>
              </div>
            </div>
          </Card>
        </>
      )}

      <ProductFormDialog product={editing} busy={busy} onSubmit={saveProduct} onClose={() => setEditing(undefined)} />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete product?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.name} ({deleting?.sku}) will be removed from the catalog. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" disabled={busy} onClick={() => void confirmDelete()}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
