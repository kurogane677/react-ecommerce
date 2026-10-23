import { Badge } from '@/components/ui/badge'
import { stockLabels, stockLevel, type Product, type ProductStatus } from '@/features/catalog/types'

const statusBadge: Record<ProductStatus, { label: string; variant: 'success' | 'secondary' | 'outline' }> = {
  active: { label: 'Active', variant: 'success' },
  draft: { label: 'Draft', variant: 'secondary' },
  archived: { label: 'Archived', variant: 'outline' },
}

const stockVariant = { 'in-stock': 'success', 'low-stock': 'warning', 'out-of-stock': 'destructive' } as const

export function StatusBadge({ status }: { status: ProductStatus }) {
  const { label, variant } = statusBadge[status]
  return <Badge variant={variant}>{label}</Badge>
}

export function StockBadge({ product }: { product: Product }) {
  const level = stockLevel(product)
  return <Badge variant={stockVariant[level]}>{stockLabels[level]}</Badge>
}
