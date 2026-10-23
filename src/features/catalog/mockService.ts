import { decodeAccessToken } from '@/features/auth/jwt'
import { handleUnauthorized } from '@/services/api'
import { delay, mockDb, persist } from '@/services/mockDb'
import { tokenStorage } from '@/services/tokenStorage'
import type { CatalogService } from './service'
import type { Product, ProductPayload } from './types'

// Checks the token itself rather than mock users, so this also works with a real backend login.
// Mirrors the backend's SellerOrAdmin policy for product mutations.
function requireCatalogManager() {
  const user = decodeAccessToken(tokenStorage.get()?.accessToken ?? '')
  if (!user) {
    handleUnauthorized()
    throw new Error('Your session has ended. Please log in again.')
  }
  if (!user.roles.some((role) => role === 'SELLER' || role === 'ADMIN')) throw new Error('You do not have access to manage products')
}

// SKUs are unique case-insensitively, as a backend would enforce
function assertUniqueSku(sku: string, exceptId?: string) {
  const taken = mockDb.products.some((product) => product.id !== exceptId && product.sku.toUpperCase() === sku.toUpperCase())
  if (taken) throw new Error(`SKU ${sku} is already in use`)
}

function toProduct(id: string, payload: ProductPayload, createdAt?: string): Product {
  const now = new Date().toISOString()
  return { ...payload, id, createdAt: createdAt ?? now, updatedAt: now }
}

export const mockCatalogService: CatalogService = {
  async getStorefrontProducts() {
    await delay()
    return mockDb.products.filter((product) => product.status === 'active')
  },
  async getProducts() {
    await delay()
    requireCatalogManager()
    return [...mockDb.products].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },
  async createProduct(payload) {
    await delay()
    requireCatalogManager()
    assertUniqueSku(payload.sku)
    const product = toProduct(crypto.randomUUID(), payload)
    mockDb.products.push(product)
    persist()
    return product
  },
  async updateProduct(id, payload) {
    await delay()
    requireCatalogManager()
    const index = mockDb.products.findIndex((product) => product.id === id)
    if (index === -1) throw new Error('Product not found')
    assertUniqueSku(payload.sku, id)
    const product = toProduct(id, payload, mockDb.products[index].createdAt)
    mockDb.products[index] = product
    persist()
    return product
  },
  async deleteProduct(id) {
    await delay()
    requireCatalogManager()
    mockDb.products = mockDb.products.filter((product) => product.id !== id)
    persist()
  },
}
