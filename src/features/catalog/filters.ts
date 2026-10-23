import { stockLevel, type Product, type ProductStatus, type StockLevel } from './types'

export interface CatalogFilters {
  search: string
  category: string
  status: ProductStatus | 'all'
  stock: StockLevel | 'all'
}

export const defaultFilters: CatalogFilters = { search: '', category: 'all', status: 'all', stock: 'all' }

export const hasActiveFilters = (filters: CatalogFilters) =>
  filters.search.trim() !== '' || filters.category !== 'all' || filters.status !== 'all' || filters.stock !== 'all'

export function filterProducts(products: Product[], filters: CatalogFilters) {
  const term = filters.search.trim().toLowerCase()
  return products.filter(
    (product) =>
      (!term || product.name.toLowerCase().includes(term) || product.sku.toLowerCase().includes(term) || product.brand.toLowerCase().includes(term)) &&
      (filters.category === 'all' || product.category === filters.category) &&
      (filters.status === 'all' || product.status === filters.status) &&
      (filters.stock === 'all' || stockLevel(product) === filters.stock),
  )
}
