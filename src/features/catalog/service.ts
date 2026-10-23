import { api, unwrap } from '@/services/api'
import { mockCatalogService } from './mockService'
import type { Product, ProductPayload } from './types'

// No backend spec exists for the catalog yet; these routes are placeholders to align once it does
const apiCatalogService = {
  // Public storefront listing: active products only, no auth required
  async getStorefrontProducts(): Promise<Product[]> {
    return unwrap<Product[]>(await api.get('/products'))
  },
  async getProducts(): Promise<Product[]> {
    return unwrap<Product[]>(await api.get('/admin/products'))
  },
  async createProduct(payload: ProductPayload): Promise<Product> {
    return unwrap<Product>(await api.post('/admin/products', payload))
  },
  async updateProduct(id: string, payload: ProductPayload): Promise<Product> {
    return unwrap<Product>(await api.put(`/admin/products/${id}`, payload))
  },
  async deleteProduct(id: string): Promise<void> {
    await api.delete(`/admin/products/${id}`)
  },
}

export type CatalogService = typeof apiCatalogService

// The real /products returns a different shape (categoryId, stockQty, isActive, paginated) and has
// no spec yet, so the catalog stays on dummy data unless VITE_USE_MOCK_CATALOG is 'false'
export const MOCK_CATALOG_ENABLED = import.meta.env.VITE_USE_MOCK_CATALOG !== 'false'

export const catalogService: CatalogService = MOCK_CATALOG_ENABLED ? mockCatalogService : apiCatalogService
