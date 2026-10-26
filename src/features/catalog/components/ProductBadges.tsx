import { Badge } from '@/components/ui/badge'
import { stockLabels, stockLevel, type Product } from '@/features/catalog/types'

const stockVariant = { 'in-stock': 'success', 'low-stock': 'warning', 'out-of-stock': 'destructive' } as const

export function StatusBadge({ isActive }: { isActive: boolean }) {
  return <Badge variant={isActive ? 'success' : 'outline'}>{isActive ? 'Active' : 'Inactive'}</Badge>
}

export function StockBadge({ product }: { product: Product }) {
  const level = stockLevel(product)
  return <Badge variant={stockVariant[level]}>{stockLabels[level]}</Badge>
}
