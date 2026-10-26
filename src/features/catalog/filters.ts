// Admin catalog filters; both run on the backend (GET /api/products ?search & ?categoryId)
export interface CatalogFilters {
  search: string
  categoryId: string
}

export const defaultFilters: CatalogFilters = { search: '', categoryId: 'all' }

export const hasActiveFilters = (filters: CatalogFilters) => filters.search.trim() !== '' || filters.categoryId !== 'all'
