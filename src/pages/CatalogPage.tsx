import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { SearchIcon, SlidersHorizontalIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  AVAILABILITY_OPTIONS,
  SORT_OPTIONS,
  activeFilterCount,
  emptyBrowseState,
  filterCatalog,
  parseBrowseState,
  sortCatalog,
  toSearchParams,
  type BrowseState,
  type SortKey,
} from '@/features/catalog/browse'
import { BrowseFilters } from '@/features/catalog/components/storefront/BrowseFilters'
import { ProductCard } from '@/features/catalog/components/storefront/ProductCard'
import { formatPrice } from '@/features/catalog/format'
import { catalogService } from '@/features/catalog/service'
import type { Product } from '@/features/catalog/types'
import { errorMessage } from '@/lib/errorMessage'
import { cn } from 'cn'

const sortItems = SORT_OPTIONS.map(({ value, label }) => ({ value, label }))

const pluralize = (count: number) => `${count} ${count === 1 ? 'product' : 'products'}`

interface Chip {
  key: string
  label: string
  remove: Partial<BrowseState>
}

function activeChips(state: BrowseState): Chip[] {
  const chips: Chip[] = []
  if (state.q.trim()) chips.push({ key: 'q', label: `“${state.q.trim()}”`, remove: { q: '' } })
  state.categories.forEach((category) =>
    chips.push({ key: `c-${category}`, label: category, remove: { categories: state.categories.filter((item) => item !== category) } }),
  )
  state.brands.forEach((brand) =>
    chips.push({ key: `b-${brand}`, label: brand, remove: { brands: state.brands.filter((item) => item !== brand) } }),
  )
  if (state.minPrice !== null || state.maxPrice !== null) {
    const label =
      state.minPrice !== null && state.maxPrice !== null
        ? `${formatPrice(state.minPrice)} – ${formatPrice(state.maxPrice)}`
        : state.minPrice !== null
          ? `From ${formatPrice(state.minPrice)}`
          : `Up to ${formatPrice(state.maxPrice ?? 0)}`
    chips.push({ key: 'price', label, remove: { minPrice: null, maxPrice: null } })
  }
  state.availability.forEach((value) =>
    chips.push({
      key: `a-${value}`,
      label: AVAILABILITY_OPTIONS.find((option) => option.value === value)?.label ?? value,
      remove: { availability: state.availability.filter((item) => item !== value) },
    }),
  )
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
          onClick={() => onRemove(chip.remove)}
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
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    catalogService
      .getStorefrontProducts()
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

  const state = parseBrowseState(searchParams)
  // The input keeps its own copy because URL updates lag behind fast typing and would drop keystrokes
  const [query, setQuery] = useState(state.q)

  // Functional so rapid successive updates build on each other; replace keeps keystrokes out of history
  function update(patch: Partial<BrowseState>) {
    if (patch.q !== undefined) setQuery(patch.q)
    setSearchParams((current) => toSearchParams({ ...parseBrowseState(current), ...patch }), { replace: true })
  }
  const clearAll = () => update({ ...emptyBrowseState, sort: state.sort })

  const results = sortCatalog(filterCatalog(products, state), state.sort)
  const chips = activeChips(state)
  const filterCount = activeFilterCount(state)
  const countLabel =
    filterCount > 0 ? `${results.length} of ${pluralize(products.length)}` : pluralize(products.length)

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
            {loading ? 'Loading products…' : countLabel}
          </p>
        </div>
        <div className="relative w-full lg:w-80">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search the collection"
            placeholder="Search by name, category or keyword"
            className="h-10 bg-card pl-9"
            value={query}
            onChange={(event) => update({ q: event.target.value })}
          />
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-6">
            {!loading && <BrowseFilters products={products} state={state} onChange={update} />}
          </div>
        </aside>

        <section aria-label="Products" className="grid content-start gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" className="h-9 bg-card lg:hidden" onClick={() => setFiltersOpen(true)} disabled={loading}>
              <SlidersHorizontalIcon data-icon="inline-start" /> Filters{filterCount > 0 && ` (${filterCount})`}
            </Button>
            {chips.length > 0 && (
              <FilterChips chips={chips} onRemove={update} onClearAll={clearAll} className="max-lg:hidden" />
            )}
            <div className="ml-auto flex items-center gap-2">
              <span id="sort-label" className="text-sm text-muted-foreground max-sm:sr-only">Sort by</span>
              <Select items={sortItems} value={state.sort} onValueChange={(sort) => update({ sort: (sort ?? 'featured') as SortKey })}>
                <SelectTrigger aria-labelledby="sort-label" className="h-9 w-48 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {sortItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {chips.length > 0 && <FilterChips chips={chips} onRemove={update} onClearAll={clearAll} className="lg:hidden" />}

          {error ? (
            <div className="grid justify-items-start gap-3 rounded-lg border border-destructive/30 bg-card p-6">
              <p className="text-destructive">{error}</p>
              <Button variant="outline" onClick={retry}>Try again</Button>
            </div>
          ) : loading ? (
            <GridSkeleton />
          ) : results.length === 0 ? (
            <div className="grid justify-items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-20 text-center">
              <p className="font-serif text-2xl">Nothing matches just yet</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Try a broader search or remove a filter to see more of the collection.
              </p>
              {filterCount > 0 && <Button variant="outline" onClick={clearAll}>Clear All</Button>}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3">
              {results.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          )}
        </section>
      </div>

      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Filters</DialogTitle>
          </DialogHeader>
          <BrowseFilters products={products} state={state} onChange={update} />
          <DialogFooter className="sticky -bottom-4 flex-row bg-popover">
            <Button variant="outline" className="flex-1 sm:flex-none" onClick={clearAll} disabled={filterCount === 0}>Clear All</Button>
            <Button className="flex-1 sm:flex-none" onClick={() => setFiltersOpen(false)}>Show {pluralize(results.length)}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
