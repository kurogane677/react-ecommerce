import { catalogService } from '@/features/catalog/service'
import type { Product } from '@/features/catalog/types'

// The largest page the backend allows
const PAGE_LIMIT = 100

// Every active product (the backend lists no inactive ones), one page after another to stay
// under the rate limit
export async function getAllActiveProducts(): Promise<Product[]> {
  const products: Product[] = []
  for (let page = 1; ; page += 1) {
    const result = await catalogService.getProducts({ page, limit: PAGE_LIMIT })
    products.push(...result.items)
    if (page >= result.pagination.totalPage || result.items.length === 0) return products
  }
}
