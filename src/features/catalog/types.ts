export const PRODUCT_STATUSES = ['active', 'draft', 'archived'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

export const PRODUCT_CATEGORIES = ['Apparel', 'Footwear', 'Accessories', 'Electronics', 'Home & Living'] as const

export interface Product {
  id: string
  name: string
  sku: string
  brand: string
  category: string
  description: string
  // Extra search keywords shown nowhere in the UI
  tags: string[]
  imageUrl: string | null
  // Pinned to the top of the storefront's "Featured" sort
  featured: boolean
  price: number
  stock: number
  // Stock at or below this level is flagged as low inventory
  lowStockThreshold: number
  status: ProductStatus
  createdAt: string
  updatedAt: string
}

export type ProductPayload = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>

export function toPayload(product: Product): ProductPayload {
  const { name, sku, brand, category, description, tags, imageUrl, featured, price, stock, lowStockThreshold, status } = product
  return { name, sku, brand, category, description, tags, imageUrl, featured, price, stock, lowStockThreshold, status }
}

export type StockLevel = 'in-stock' | 'low-stock' | 'out-of-stock'

export const stockLabels: Record<StockLevel, string> = {
  'in-stock': 'In stock',
  'low-stock': 'Low stock',
  'out-of-stock': 'Out of stock',
}

export function stockLevel(product: Pick<Product, 'stock' | 'lowStockThreshold'>): StockLevel {
  if (product.stock <= 0) return 'out-of-stock'
  if (product.stock <= product.lowStockThreshold) return 'low-stock'
  return 'in-stock'
}
