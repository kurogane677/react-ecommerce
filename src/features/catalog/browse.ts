import type { Product } from './types'

export const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name A–Z' },
] as const
export type SortKey = (typeof SORT_OPTIONS)[number]['value']

export const AVAILABILITY_OPTIONS = [
  { value: 'in-stock', label: 'In stock' },
  { value: 'sold-out', label: 'Sold out' },
] as const
export type Availability = (typeof AVAILABILITY_OPTIONS)[number]['value']

export const PRICE_PRESETS = [
  { label: 'Under Rp100.000', min: null, max: 100_000 },
  { label: 'Rp100.000 – Rp250.000', min: 100_000, max: 250_000 },
  { label: 'Rp250.000 – Rp500.000', min: 250_000, max: 500_000 },
  { label: 'Over Rp500.000', min: 500_000, max: null },
] as const

export interface BrowseState {
  q: string
  categories: string[]
  brands: string[]
  availability: Availability[]
  minPrice: number | null
  maxPrice: number | null
  sort: SortKey
}

export const emptyBrowseState: BrowseState = {
  q: '',
  categories: [],
  brands: [],
  availability: [],
  minPrice: null,
  maxPrice: null,
  sort: 'featured',
}

const isSortKey = (value: string | null): value is SortKey => SORT_OPTIONS.some((option) => option.value === value)
const isAvailability = (value: string): value is Availability => AVAILABILITY_OPTIONS.some((option) => option.value === value)

function toPrice(value: string | null) {
  if (!value) return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

// The browse state lives in the URL so filtered views can be bookmarked and shared
export function parseBrowseState(params: URLSearchParams): BrowseState {
  const sort = params.get('sort')
  return {
    q: params.get('q') ?? '',
    categories: params.getAll('category'),
    brands: params.getAll('brand'),
    availability: params.getAll('availability').filter(isAvailability),
    minPrice: toPrice(params.get('min')),
    maxPrice: toPrice(params.get('max')),
    sort: isSortKey(sort) ? sort : 'featured',
  }
}

export function toSearchParams(state: BrowseState) {
  const params = new URLSearchParams()
  if (state.q) params.set('q', state.q)
  state.categories.forEach((category) => params.append('category', category))
  state.brands.forEach((brand) => params.append('brand', brand))
  state.availability.forEach((value) => params.append('availability', value))
  if (state.minPrice !== null) params.set('min', String(state.minPrice))
  if (state.maxPrice !== null) params.set('max', String(state.maxPrice))
  if (state.sort !== 'featured') params.set('sort', state.sort)
  return params
}

// Sort is a view preference, not a filter, so it doesn't count here and survives "Clear All"
export function activeFilterCount(state: BrowseState) {
  return (
    (state.q.trim() ? 1 : 0) +
    state.categories.length +
    state.brands.length +
    state.availability.length +
    (state.minPrice !== null || state.maxPrice !== null ? 1 : 0)
  )
}

const searchableText = (product: Product) =>
  [product.name, product.category, product.brand, product.description, ...product.tags].join(' ').toLowerCase()

const availabilityOf = (product: Product): Availability => (product.stock > 0 ? 'in-stock' : 'sold-out')

type Facet = 'categories' | 'brands' | 'availability'

// `ignore` drops one facet so its option counts reflect the other active filters
export function filterCatalog(products: Product[], state: BrowseState, ignore?: Facet) {
  const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean)
  return products.filter((product) => {
    const text = terms.length ? searchableText(product) : ''
    return (
      terms.every((term) => text.includes(term)) &&
      (ignore === 'categories' || !state.categories.length || state.categories.includes(product.category)) &&
      (ignore === 'brands' || !state.brands.length || state.brands.includes(product.brand)) &&
      (ignore === 'availability' || !state.availability.length || state.availability.includes(availabilityOf(product))) &&
      (state.minPrice === null || product.price >= state.minPrice) &&
      (state.maxPrice === null || product.price <= state.maxPrice)
    )
  })
}

const byName = (a: Product, b: Product) => a.name.localeCompare(b.name, 'id')
const byNewest = (a: Product, b: Product) => b.createdAt.localeCompare(a.createdAt)

const comparators: Record<SortKey, (a: Product, b: Product) => number> = {
  featured: (a, b) => Number(b.featured) - Number(a.featured) || byNewest(a, b),
  newest: byNewest,
  'price-asc': (a, b) => a.price - b.price || byName(a, b),
  'price-desc': (a, b) => b.price - a.price || byName(a, b),
  'name-asc': byName,
}

export const sortCatalog = (products: Product[], sort: SortKey) => [...products].sort(comparators[sort])

// Option values with how many products each would show, given the other active filters
export function facetCounts(products: Product[], state: BrowseState, facet: Facet, valueOf: (product: Product) => string) {
  const counts = new Map<string, number>()
  for (const product of filterCatalog(products, state, facet)) {
    const value = valueOf(product)
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return counts
}

export const facetValues = {
  categories: (product: Product) => product.category,
  brands: (product: Product) => product.brand,
  availability: availabilityOf,
}

export const uniqueSorted = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b))
