import { useState, type MouseEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { SearchIcon, SlidersHorizontalIcon, XIcon } from 'lucide-react'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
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
}

function FilterChips({ chips, onRemove, onClearAll }: FilterChipsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <Button
          key={chip.key}
          variant="secondary"
          className="h-8 rounded-full pr-2 pl-3 font-normal"
          onClick={() => onRemove({ ...chip.remove, page: 1 })}
          aria-label={`Remove filter ${chip.label}`}
        >
          {chip.label} <XIcon data-icon="inline-end" className="text-muted-foreground" aria-hidden />
        </Button>
      ))}
      <Button variant="link" className="h-8 px-1 text-muted-foreground hover:text-foreground" onClick={onClearAll}>Clear all</Button>
    </div>
  )
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="grid gap-3 rounded-xl ring-1 ring-border">
          <Skeleton className="aspect-[4/5] rounded-t-xl rounded-b-none" />
          <div className="grid gap-2 px-4 pb-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-2 h-8 w-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

// First, last, and the pages around the current one, with gaps as ellipses
function pageWindow(current: number, total: number): (number | 'gap')[] {
  const pages = new Set([1, total, current - 1, current, current + 1].filter((page) => page >= 1 && page <= total))
  const sorted = [...pages].sort((a, b) => a - b)
  return sorted.flatMap((page, index) => (index > 0 && page - sorted[index - 1] > 1 ? ['gap' as const, page] : [page]))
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

  const pageHref = (next: number) => `?${toSearchParams({ ...state, page: next }).toString()}`
  // Links keep real hrefs (open in a new tab, copy link); a plain click stays in the app
  function goToPage(event: MouseEvent, next: number) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    if (next < 1 || next > totalPages || next === state.page || loading) return
    setSearchParams((current) => toSearchParams({ ...parseBrowseState(current), page: next }))
    document.getElementById('catalog-results')?.scrollIntoView({ block: 'start' })
  }

  const chips = activeChips(state, categories ?? [])
  const filterCount = activeFilterCount(state)
  const total = page?.pagination.total ?? 0
  const totalPages = Math.max(1, page?.pagination.totalPage ?? 1)
  const products = page?.items ?? []
  const firstLoad = loading && !page
  const sidebarFilterCount = (state.categoryId ? 1 : 0) + (state.minPrice !== null || state.maxPrice !== null ? 1 : 0)

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-8 px-4 pt-8 pb-20 sm:px-6 lg:gap-10 lg:px-8 lg:pt-12">
      <header className="grid gap-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link to="/" />}>Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Shop</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="grid gap-6 lg:grid-cols-[1fr_24rem] lg:items-end">
          <div className="grid gap-3">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">The Collection</h1>
            <p className="max-w-xl text-pretty text-muted-foreground">
              Considered essentials from independent makers — clothing, everyday carry and pieces for the home,
              chosen to be used often and kept for years.
            </p>
          </div>
          <div className="grid gap-1.5">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                type="search"
                aria-label="Search the collection"
                aria-describedby="catalog-search-hint"
                placeholder="Search products"
                className="h-11 rounded-full pl-10 text-base md:text-sm"
                value={query}
                onChange={(event) => update({ q: event.target.value, page: 1 })}
              />
            </div>
            {/* The backend searches whole words (full-text) or an exact SKU */}
            <p id="catalog-search-hint" className="px-4 text-xs text-muted-foreground">Matches whole words or an exact SKU.</p>
          </div>
        </div>
      </header>

      <div className="grid gap-8 border-t pt-8 lg:grid-cols-[14rem_1fr] lg:gap-12">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-24">
            <BrowseFilters categories={categories} state={state} onChange={update} />
          </div>
        </aside>

        <section id="catalog-results" aria-label="Products" className="grid scroll-mt-24 content-start gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {firstLoad ? 'Loading products…' : filterCount > 0 ? `${pluralize(total)} found` : pluralize(total)}
            </p>
            <Button variant="outline" className="h-9 rounded-full px-4 lg:hidden" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontalIcon data-icon="inline-start" aria-hidden /> Filters
              {sidebarFilterCount > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-primary text-[0.65rem] text-primary-foreground tabular-nums">{sidebarFilterCount}</span>
              )}
            </Button>
          </div>
          {chips.length > 0 && <FilterChips chips={chips} onRemove={update} onClearAll={clearAll} />}

          {error ? (
            <div className="grid justify-items-start gap-3 rounded-xl p-6 ring-1 ring-destructive/30">
              <p className="text-destructive">{error}</p>
              <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>
            </div>
          ) : firstLoad ? (
            <GridSkeleton />
          ) : products.length === 0 ? (
            <div className="grid justify-items-center gap-3 rounded-xl border border-dashed px-6 py-20 text-center">
              <p className="text-xl font-semibold tracking-tight">Nothing matches just yet</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Try a whole word, an exact SKU, or remove a filter to see more of the collection.
              </p>
              {filterCount > 0 && <Button variant="outline" className="mt-2 h-9 rounded-full px-4" onClick={clearAll}>Clear all filters</Button>}
            </div>
          ) : (
            <>
              <div
                aria-busy={loading}
                className={cn('grid grid-cols-2 gap-3 transition-opacity sm:gap-6 xl:grid-cols-3', loading && 'opacity-60')}
              >
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} categoryName={categoryLabel(categories ?? [], product.categoryId)} />
                ))}
              </div>
              {totalPages > 1 && (
                <Pagination className="border-t pt-6">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href={pageHref(Math.max(1, state.page - 1))}
                        aria-disabled={state.page <= 1}
                        className={cn(state.page <= 1 && 'pointer-events-none opacity-50')}
                        onClick={(event) => goToPage(event, state.page - 1)}
                      />
                    </PaginationItem>
                    {pageWindow(state.page, totalPages).map((entry, index) =>
                      entry === 'gap' ? (
                        <PaginationItem key={`gap-${index}`}><PaginationEllipsis /></PaginationItem>
                      ) : (
                        <PaginationItem key={entry}>
                          <PaginationLink href={pageHref(entry)} isActive={entry === state.page} onClick={(event) => goToPage(event, entry)}>
                            {entry}
                          </PaginationLink>
                        </PaginationItem>
                      ),
                    )}
                    <PaginationItem>
                      <PaginationNext
                        href={pageHref(Math.min(totalPages, state.page + 1))}
                        aria-disabled={state.page >= totalPages}
                        className={cn(state.page >= totalPages && 'pointer-events-none opacity-50')}
                        onClick={(event) => goToPage(event, state.page + 1)}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </>
          )}
        </section>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="left" className="w-[min(22rem,100vw)] gap-0">
          <SheetHeader className="border-b">
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-4">
            <BrowseFilters categories={categories} state={state} onChange={update} />
          </div>
          <SheetFooter className="flex-row border-t">
            <Button variant="outline" className="h-10 flex-1" onClick={clearAll} disabled={filterCount === 0}>Clear all</Button>
            <Button className="h-10 flex-1" onClick={() => setFiltersOpen(false)}>
              {loading ? 'Show results' : `Show ${pluralize(total)}`}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </main>
  )
}
