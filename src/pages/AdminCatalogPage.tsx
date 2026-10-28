import { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, FolderTreeIcon, PackageIcon, PlusIcon, type LucideIcon } from 'lucide-react'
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
import { defaultFilters, hasActiveFilters, type CatalogFilters } from '@/features/catalog/filters'
import { ProductFormDialog } from '@/features/catalog/components/ProductFormDialog'
import { ProductTable } from '@/features/catalog/components/ProductTable'
import { formatNumber } from '@/features/catalog/format'
import { useCategories, useProducts } from '@/features/catalog/hooks'
import { catalogService } from '@/features/catalog/service'
import type { Product, ProductImage, ProductPayload } from '@/features/catalog/types'
import { errorMessage } from '@/lib/errorMessage'
import { cn } from 'cn'

const PAGE_SIZE = 10

function StatCard({ label, value, hint, icon: Icon, tone }: { label: string; value: string; hint: string; icon: LucideIcon; tone: string }) {
  return (
    <div className="grid gap-1.5 rounded-xl bg-card p-4 shadow-xs ring-1 ring-border">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className={cn('grid size-8 place-items-center rounded-lg', tone)}><Icon className="size-4" /></span>
      </div>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  )
}

function CatalogSkeleton() {
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {[0, 1].map((i) => <Skeleton key={i} className="h-28 rounded-xl bg-card" />)}
      </div>
      <Skeleton className="h-[28rem] rounded-xl bg-card" />
    </div>
  )
}

export default function AdminCatalogPage() {
  const [filters, setFilters] = useState<CatalogFilters>(defaultFilters)
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // undefined = dialog closed, null = adding a new product
  const [editing, setEditing] = useState<Product | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<Product | null>(null)

  // Search, category and paging run on the backend, which only lists active products by name
  const { page: result, loading, error: loadError } = useProducts(
    {
      search: filters.search.trim() || undefined,
      categoryId: filters.categoryId === 'all' ? undefined : filters.categoryId,
      page,
      limit: PAGE_SIZE,
    },
    reloadKey,
  )
  const { categories } = useCategories()
  const reload = () => setReloadKey((key) => key + 1)

  function changeFilters(next: CatalogFilters) {
    setFilters(next)
    setPage(1)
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

  // Refetched afterwards: the server decides order (by name) and drops deactivated products.
  // A new product's images upload one by one after it's created; if one fails the product is
  // already saved, so the dialog switches to editing it, where images can be added again.
  async function saveProduct(payload: ProductPayload, idempotencyKey: string, newImages: File[]) {
    const target = editing
    const ok = await mutate(async () => {
      if (target) {
        await catalogService.updateProduct(target.id, payload)
        reload()
        return
      }
      const created = await catalogService.createProduct(payload, idempotencyKey)
      reload()
      const uploaded: ProductImage[] = []
      for (const file of newImages) {
        try {
          uploaded.push(await catalogService.uploadImage(created.id, file))
        } catch (err) {
          setEditing({ ...created, images: [...created.images, ...uploaded] })
          reload()
          throw new Error(`The product was added, but ${file.name} couldn't be uploaded (${errorMessage(err).replace(/\.$/, '')}). Add the missing images below.`, { cause: err })
        }
      }
      if (uploaded.length) reload()
    })
    if (ok) setEditing(undefined)
    return ok
  }

  function openEditor(product: Product | null) {
    setError(null)
    setEditing(product)
  }

  async function confirmDelete() {
    const target = deleting
    if (!target) return
    await mutate(async () => {
      await catalogService.deleteProduct(target.id)
      reload()
    })
    // Closes even on failure so the dialog doesn't cover the error banner
    setDeleting(null)
  }

  const products = result?.items ?? []
  const total = result?.pagination.total ?? 0
  const pageCount = Math.max(1, result?.pagination.totalPage ?? 1)
  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const firstLoad = loading && !result
  const shownError = error ?? loadError

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-xl font-semibold tracking-tight">Catalog</h1>
          <p className="text-sm text-muted-foreground">Manage products, pricing and inventory levels.</p>
        </div>
        <Button className="h-9 px-3" onClick={() => openEditor(null)} disabled={categories === null}>
          <PlusIcon data-icon="inline-start" /> Add product
        </Button>
      </header>

      {shownError && (
        <Card className="ring-destructive/40">
          <CardContent className="flex items-center justify-between gap-3 text-destructive">
            <p>{shownError}</p>
            {loadError && <Button variant="outline" size="sm" onClick={reload}>Retry</Button>}
          </CardContent>
        </Card>
      )}

      {firstLoad && !loadError ? (
        <CatalogSkeleton />
      ) : (
        <>
          <section aria-label="Catalog summary" className="grid grid-cols-2 gap-3 sm:gap-4">
            <StatCard
              label={hasActiveFilters(filters) ? 'Matching products' : 'Active products'}
              value={formatNumber(total)}
              hint={hasActiveFilters(filters) ? 'For the current search and category' : 'Visible in the storefront'}
              icon={PackageIcon}
              tone="bg-success/10 text-success"
            />
            <StatCard
              label="Categories"
              value={categories ? formatNumber(categories.length) : '—'}
              hint="Including subcategories"
              icon={FolderTreeIcon}
              tone="bg-muted text-foreground"
            />
          </section>

          <Card className="gap-0 py-0">
            <div className="border-b p-4">
              <CatalogToolbar filters={filters} categories={categories ?? []} onChange={changeFilters} />
            </div>
            <div aria-busy={loading} className={cn('transition-opacity', loading && 'opacity-60')}>
              <ProductTable
                products={products}
                categories={categories ?? []}
                busy={busy}
                onEdit={openEditor}
                onDelete={setDeleting}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                {total === 0 ? 'No results' : `Showing ${rangeStart}–${rangeStart + products.length - 1} of ${formatNumber(total)} products`}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Page {page} of {pageCount}</span>
                <Button variant="outline" size="icon" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
                  <ChevronLeftIcon />
                </Button>
                <Button variant="outline" size="icon" aria-label="Next page" disabled={page >= pageCount || loading} onClick={() => setPage(page + 1)}>
                  <ChevronRightIcon />
                </Button>
              </div>
            </div>
          </Card>
        </>
      )}

      <ProductFormDialog
        product={editing}
        categories={categories ?? []}
        busy={busy}
        error={editing !== undefined ? error : null}
        onSubmit={saveProduct}
        onImagesChange={reload}
        onClose={() => {
          setEditing(undefined)
          setError(null)
        }}
      />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete product?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.name} ({deleting?.sku}) will be removed from the storefront and this list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={busy} onClick={() => void confirmDelete()}>
              {busy ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
