import type { ProductQuery } from './types'

// Filtering, search and paging all run on the backend (GET /api/products), which only sorts by
// name, so there is no sort control.
export const STOREFRONT_PAGE_SIZE = 12

export const PRICE_PRESETS = [
  { label: 'Under Rp100.000', min: null, max: 100_000 },
  { label: 'Rp100.000 – Rp250.000', min: 100_000, max: 250_000 },
  { label: 'Rp250.000 – Rp500.000', min: 250_000, max: 500_000 },
  { label: 'Over Rp500.000', min: 500_000, max: null },
] as const

export interface BrowseState {
  q: string
  categoryId: string | null
  minPrice: number | null
  maxPrice: number | null
  page: number
}

export const emptyBrowseState: BrowseState = { q: '', categoryId: null, minPrice: null, maxPrice: null, page: 1 }

function toPrice(value: string | null) {
  if (!value) return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

function toPage(value: string | null) {
  const number = Number(value)
  return Number.isInteger(number) && number > 1 ? number : 1
}

// The browse state lives in the URL so filtered views can be bookmarked and shared
export function parseBrowseState(params: URLSearchParams): BrowseState {
  return {
    q: params.get('q') ?? '',
    categoryId: params.get('category'),
    minPrice: toPrice(params.get('min')),
    maxPrice: toPrice(params.get('max')),
    page: toPage(params.get('page')),
  }
}

export function toSearchParams(state: BrowseState) {
  const params = new URLSearchParams()
  if (state.q) params.set('q', state.q)
  if (state.categoryId) params.set('category', state.categoryId)
  if (state.minPrice !== null) params.set('min', String(state.minPrice))
  if (state.maxPrice !== null) params.set('max', String(state.maxPrice))
  if (state.page > 1) params.set('page', String(state.page))
  return params
}

export function activeFilterCount(state: BrowseState) {
  return (state.q.trim() ? 1 : 0) + (state.categoryId ? 1 : 0) + (state.minPrice !== null || state.maxPrice !== null ? 1 : 0)
}

export function toProductQuery(state: BrowseState, limit: number): ProductQuery {
  return {
    search: state.q.trim() || undefined,
    categoryId: state.categoryId ?? undefined,
    minPrice: state.minPrice ?? undefined,
    maxPrice: state.maxPrice ?? undefined,
    page: state.page,
    limit,
  }
}
