import { isAxiosError } from 'axios'
import { api, MOCK_API_ENABLED, unwrap, type ApiResponse } from '@/services/api'
import {
  sortImages,
  toProduct,
  type Category,
  type CategoryPayload,
  type Page,
  type Pagination,
  type Product,
  type ProductImage,
  type ProductPayload,
  type ProductQuery,
  type ProductResponse,
} from './types'

// Reads are anonymous, so they work in every mode. Writes need a real SELLER/ADMIN session: with
// the mock API on, the mock token would get a 401 and end the session, so they're refused up front.
function requireRealSession() {
  if (MOCK_API_ENABLED) throw new Error('Managing the catalog needs the real backend. Set VITE_USE_MOCK_API=false and log in again.')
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
  // Anonymous. Unlike the list, this also returns inactive products; null when the id is unknown.
  async getProduct(id: string): Promise<Product | null> {
    try {
      return toProduct(unwrap<ProductResponse>(await api.get(`/products/${id}`)))
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) return null
      throw error
    }
  },
  async getCategories(): Promise<Category[]> {
    return unwrap<Category[]>(await api.get('/categories'))
  },
  // Category writes are ADMIN only. Names are unique, compared case-insensitively.
  async createCategory(payload: CategoryPayload): Promise<Category> {
    requireRealSession()
    return unwrap<Category>(await api.post('/categories', payload))
  },
  async updateCategory(id: string, payload: CategoryPayload): Promise<Category> {
    requireRealSession()
    return unwrap<Category>(await api.put(`/categories/${id}`, payload))
  },
  // Soft delete. The backend doesn't check for subcategories or products, so callers do.
  async deleteCategory(id: string): Promise<void> {
    requireRealSession()
    await api.delete(`/categories/${id}`)
  },
  // Active products directly in this category (not its children); inactive ones aren't listed
  async countProducts(categoryId: string): Promise<number> {
    return (await this.getProducts({ categoryId, limit: 1 })).pagination.total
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

  // Images (ProductImagesController). Reads are anonymous; writes need the product's seller or an admin.
  async getImages(productId: string): Promise<ProductImage[]> {
    return sortImages(unwrap<ProductImage[]>(await api.get(`/products/${productId}/images`)))
  },
  // Multipart; the backend stores it as WebP in object storage. The first image becomes primary.
  async uploadImage(productId: string, file: File): Promise<ProductImage> {
    requireRealSession()
    const form = new FormData()
    form.append('file', file)
    return unwrap<ProductImage>(await api.post(`/products/${productId}/images/upload`, form))
  },
  // Unsets the previous primary image
  async setPrimaryImage(productId: string, imageId: string): Promise<void> {
    requireRealSession()
    await api.put(`/products/${productId}/images/${imageId}`, { isPrimary: true })
  },
  // Also deletes the stored file; a deleted primary passes to the next image
  async deleteImage(productId: string, imageId: string): Promise<void> {
    requireRealSession()
    await api.delete(`/products/${productId}/images/${imageId}`)
  },
}
