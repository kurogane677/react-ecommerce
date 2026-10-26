import { api, MOCK_API_ENABLED, unwrap, type ApiResponse } from '@/services/api'
import { toProduct, type Category, type Page, type Pagination, type Product, type ProductPayload, type ProductQuery, type ProductResponse } from './types'

// Reads are anonymous, so they work in every mode. Writes need a real SELLER/ADMIN session: with
// the mock API on, the mock token would get a 401 and end the session, so they're refused up front.
function requireRealSession() {
  if (MOCK_API_ENABLED) throw new Error('Managing products needs the real backend. Set VITE_USE_MOCK_API=false and log in again.')
}

// Drops empty values so the query string only carries active filters
function toParams(query: ProductQuery) {
  return Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined && value !== '' && value !== null))
}

export const catalogService = {
  // The paged envelope is { success, data: [...], pagination }, so it's read directly instead of unwrap()
  async getProducts(query: ProductQuery): Promise<Page<Product>> {
    const { data } = await api.get<ApiResponse<ProductResponse[]> & { pagination: Pagination }>('/products', { params: toParams(query) })
    return { items: data.data.map(toProduct), pagination: data.pagination }
  },
  async getCategories(): Promise<Category[]> {
    return unwrap<Category[]>(await api.get('/categories'))
  },
  // The key makes a retried or double-submitted create return the same product instead of a copy
  async createProduct(payload: ProductPayload, idempotencyKey: string): Promise<Product> {
    requireRealSession()
    const body: Omit<ProductPayload, 'isActive'> & { isActive?: boolean } = { ...payload }
    delete body.isActive
    return toProduct(unwrap<ProductResponse>(await api.post('/products', body, { headers: { 'Idempotency-Key': idempotencyKey } })))
  },
  async updateProduct(id: string, payload: ProductPayload): Promise<Product> {
    requireRealSession()
    return toProduct(unwrap<ProductResponse>(await api.put(`/products/${id}`, payload)))
  },
  // Soft delete on the backend
  async deleteProduct(id: string): Promise<void> {
    requireRealSession()
    await api.delete(`/products/${id}`)
  },
}
