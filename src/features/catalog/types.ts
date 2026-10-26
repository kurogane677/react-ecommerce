// Shapes returned by the backend's catalog endpoints (Ecommerce.Application/Catalog/CatalogDtos.cs).
// docs/catalog.md in the backend repo describes older /api/catalog/* routes; the source is the truth.

export interface ProductImageResponse {
  id: string
  productId: string
  url: string
  sortOrder: number
  isPrimary: boolean
}

export interface ProductResponse {
  id: string
  categoryId: string | null
  name: string
  description: string | null
  price: number
  sku: string
  stockQty: number
  isActive: boolean
  attributesJson: string | null
  images: ProductImageResponse[] | null
}

export interface Category {
  id: string
  name: string
  parentId: string | null
}

export interface Pagination {
  total: number
  page: number
  limit: number
  totalPage: number
}

export interface Page<T> {
  items: T[]
  pagination: Pagination
}

// GET /api/products: active products only, ordered by name. `search` is full-text (whole words)
// or an exact SKU; `categoryId` matches that category only, not its children.
export interface ProductQuery {
  search?: string
  categoryId?: string
  minPrice?: number
  maxPrice?: number
  page?: number
  limit?: number
}

export interface Product {
  id: string
  categoryId: string | null
  name: string
  description: string
  price: number
  sku: string
  stock: number
  isActive: boolean
  // Free-form JSON on the backend; seeded data uses color, material and weightKg
  attributes: Record<string, unknown>
  attributesJson: string | null
  imageUrl: string | null
}

// Create/update body (CreateProductRequest/UpdateProductRequest). A blank SKU on create makes
// the backend generate one; isActive is only accepted on update.
export interface ProductPayload {
  categoryId: string | null
  name: string
  description: string | null
  price: number
  sku: string | null
  stockQty: number
  isActive: boolean
  attributesJson: string | null
}

function parseAttributes(json: string | null): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(json ?? '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export function toProduct(response: ProductResponse): Product {
  const images = [...(response.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
  return {
    id: response.id,
    categoryId: response.categoryId,
    name: response.name,
    description: response.description ?? '',
    price: response.price,
    sku: response.sku,
    stock: response.stockQty,
    isActive: response.isActive,
    attributes: parseAttributes(response.attributesJson),
    attributesJson: response.attributesJson,
    imageUrl: (images.find((image) => image.isPrimary) ?? images[0])?.url ?? null,
  }
}

export function toPayload(product: Product): ProductPayload {
  return {
    categoryId: product.categoryId,
    name: product.name,
    description: product.description || null,
    price: product.price,
    sku: product.sku,
    stockQty: product.stock,
    isActive: product.isActive,
    attributesJson: product.attributesJson,
  }
}

// The backend has no low-stock threshold, so this is a display-only frontend rule
export const LOW_STOCK_THRESHOLD = 10

export type StockLevel = 'in-stock' | 'low-stock' | 'out-of-stock'

export const stockLabels: Record<StockLevel, string> = {
  'in-stock': 'In stock',
  'low-stock': 'Low stock',
  'out-of-stock': 'Out of stock',
}

export function stockLevel(product: Pick<Product, 'stock'>): StockLevel {
  if (product.stock <= 0) return 'out-of-stock'
  if (product.stock <= LOW_STOCK_THRESHOLD) return 'low-stock'
  return 'in-stock'
}

// Readable text attributes (e.g. color, material) for display; skips numbers like weightKg
export function textAttributes(product: Product) {
  return Object.entries(product.attributes)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].trim() !== '')
    .map(([key, value]) => ({ key, value }))
}

// "Parent / Child" names, since categories nest through parentId
export function categoryLabel(categories: Category[], id: string | null) {
  if (!id) return 'Uncategorized'
  const byId = new Map(categories.map((category) => [category.id, category]))
  const names: string[] = []
  const seen = new Set<string>()
  for (let current = byId.get(id); current && !seen.has(current.id); current = current.parentId ? byId.get(current.parentId) : undefined) {
    seen.add(current.id)
    names.unshift(current.name)
  }
  return names.length ? names.join(' / ') : 'Unknown category'
}

// Categories with their full path, sorted for pickers
export const categoryOptions = (categories: Category[]) =>
  categories
    .map((category) => ({ value: category.id, label: categoryLabel(categories, category.id) }))
    .sort((a, b) => a.label.localeCompare(b.label))
