import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon, SlidersHorizontalIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  STOREFRONT_PAGE_SIZE,
  activeFilterCount,
  emptyBrowseState,
  parseBrowseState,
  toProductQuery,
  toSearchParams,
  type BrowseState,
} from '@/features/catalog/browse'
import { BrowseFilters } from '@/features/catalog/components/storefront/BrowseFilters'
import { ProductCard } from '@/features/catalog/components/storefront/ProductCard'
import { formatNumber, formatPrice } from '@/features/catalog/format'
import { useCategories, useProducts } from '@/features/catalog/hooks'
import { categoryLabel, type Category } from '@/features/catalog/types'
import { cn } from 'cn'

const pluralize = (count: number) => `${formatNumber(count)} ${count === 1 ? 'product' : 'products'}`

interface Chip {
  key: string
  label: string
  remove: Partial<BrowseState>
}

function activeChips(state: BrowseState, categories: Category[]): Chip[] {
  const chips: Chip[] = []
  if (state.q.trim()) chips.push({ key: 'q', label: `“${state.q.trim()}”`, remove: { q: '' } })
  if (state.categoryId) chips.push({ key: 'category', label: categoryLabel(categories, state.categoryId), remove: { categoryId: null } })
  if (state.minPrice !== null || state.maxPrice !== null) {
    const label =
      state.minPrice !== null && state.maxPrice !== null
        ? `${formatPrice(state.minPrice)} – ${formatPrice(state.maxPrice)}`
        : state.minPrice !== null
          ? `From ${formatPrice(state.minPrice)}`
          : `Up to ${formatPrice(state.maxPrice ?? 0)}`
    chips.push({ key: 'price', label, remove: { minPrice: null, maxPrice: null } })
  }
  return chips
}

interface FilterChipsProps {
  chips: Chip[]
  onRemove: (patch: Partial<BrowseState>) => void
  onClearAll: () => void
  className?: string
}

function FilterChips({ chips, onRemove, onClearAll, className }: FilterChipsProps) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => onRemove({ ...chip.remove, page: 1 })}
          className="inline-flex h-7 items-center gap-1.5 rounded-full border bg-card px-3 text-xs transition-colors hover:border-foreground/30"
          aria-label={`Remove filter ${chip.label}`}
        >
          {chip.label} <XIcon className="size-3 text-muted-foreground" />
        </button>
      ))}
      <Button variant="link" className="h-7 px-1 text-xs" onClick={onClearAll}>Clear All</Button>
    </div>
  )
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="grid gap-3">
          <Skeleton className="aspect-[4/5] rounded-lg" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  )
}

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const state = parseBrowseState(searchParams)
  const { page, loading, error } = useProducts(toProductQuery(state, STOREFRONT_PAGE_SIZE), reloadKey)
  const { categories } = useCategories()
  // The input keeps its own copy because URL updates lag behind fast typing and would drop keystrokes
  const [query, setQuery] = useState(state.q)

  // Functional so rapid successive updates build on each other; replace keeps keystrokes out of history
  function update(patch: Partial<BrowseState>) {
    if (patch.q !== undefined) setQuery(patch.q)
    setSearchParams((current) => toSearchParams({ ...parseBrowseState(current), ...patch }), { replace: true })
  }
  const clearAll = () => update(emptyBrowseState)

  function goToPage(next: number) {
    setSearchParams((current) => toSearchParams({ ...parseBrowseState(current), page: next }))
    document.getElementById('catalog-results')?.scrollIntoView({ block: 'start' })
  }

  const chips = activeChips(state, categories ?? [])
  const filterCount = activeFilterCount(state)
  const total = page?.pagination.total ?? 0
  const totalPages = Math.max(1, page?.pagination.totalPage ?? 1)
  const products = page?.items ?? []
  const firstLoad = loading && !page

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-10 px-4 pt-8 pb-16 sm:px-6 lg:px-8 lg:pt-10">
      <header className="grid gap-6 border-b pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="grid gap-4">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-muted-foreground">
              <li><Link to="/" className="transition-colors hover:text-foreground">Home</Link></li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-foreground">Catalog</li>
            </ol>
          </nav>
          <div className="grid gap-3">
            <h1 className="font-serif text-4xl font-normal tracking-tight sm:text-5xl">The Collection</h1>
            <p className="max-w-xl text-pretty text-muted-foreground">
              Considered essentials from independent makers — clothing, everyday carry and pieces for the home,
              chosen to be used often and kept for years.
            </p>
          </div>
          <p className="text-sm font-medium" aria-live="polite">
            {firstLoad ? 'Loading products…' : filterCount > 0 ? `${pluralize(total)} found` : pluralize(total)}
          </p>
        </div>
        <div className="grid w-full gap-1.5 lg:w-80">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search the collection"
              aria-describedby="catalog-search-hint"
              placeholder="Search products"
              className="h-10 bg-card pl-9"
              value={query}
              onChange={(event) => update({ q: event.target.value, page: 1 })}
            />
          </div>
          {/* The backend searches whole words (full-text) or an exact SKU */}
          <p id="catalog-search-hint" className="text-xs text-muted-foreground">Matches whole words or an exact SKU.</p>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-6">
            <BrowseFilters categories={categories} state={state} onChange={update} />
          </div>
        </aside>

        <section id="catalog-results" aria-label="Products" className="grid scroll-mt-6 content-start gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" className="h-9 bg-card lg:hidden" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontalIcon data-icon="inline-start" /> Filters{filterCount > 0 && ` (${filterCount})`}
            </Button>
            {chips.length > 0 && <FilterChips chips={chips} onRemove={update} onClearAll={clearAll} />}
          </div>

          {error ? (
            <div className="grid justify-items-start gap-3 rounded-lg border border-destructive/30 bg-card p-6">
              <p className="text-destructive">{error}</p>
              <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>
            </div>
          ) : firstLoad ? (
            <GridSkeleton />
          ) : products.length === 0 ? (
            <div className="grid justify-items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-20 text-center">
              <p className="font-serif text-2xl">Nothing matches just yet</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Try a whole word, an exact SKU, or remove a filter to see more of the collection.
              </p>
              {filterCount > 0 && <Button variant="outline" onClick={clearAll}>Clear All</Button>}
            </div>
          ) : (
            <>
              <div
                aria-busy={loading}
                className={cn('grid grid-cols-2 gap-x-4 gap-y-10 transition-opacity sm:gap-x-6 xl:grid-cols-3', loading && 'opacity-60')}
              >
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} categoryName={categoryLabel(categories ?? [], product.categoryId)} />
                ))}
              </div>
              {totalPages > 1 && (
                <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t pt-6">
                  <Button variant="outline" className="h-9 bg-card" disabled={state.page <= 1 || loading} onClick={() => goToPage(state.page - 1)}>
                    <ChevronLeftIcon data-icon="inline-start" /> Previous
                  </Button>
                  <span className="text-sm text-muted-foreground tabular-nums">Page {state.page} of {totalPages}</span>
                  <Button variant="outline" className="h-9 bg-card" disabled={state.page >= totalPages || loading} onClick={() => goToPage(state.page + 1)}>
                    Next <ChevronRightIcon data-icon="inline-end" />
                  </Button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>

      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Filters</DialogTitle>
          </DialogHeader>
          <BrowseFilters categories={categories} state={state} onChange={update} />
          <DialogFooter className="sticky -bottom-4 flex-row bg-popover">
            <Button variant="outline" className="flex-1 sm:flex-none" onClick={clearAll} disabled={filterCount === 0}>Clear All</Button>
            <Button className="flex-1 sm:flex-none" onClick={() => setFiltersOpen(false)}>
              {loading ? 'Show results' : `Show ${pluralize(total)}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
