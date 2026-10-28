import { Badge } from '@/components/ui/badge'
import type { OrderStatus } from '@/features/checkout/types'
import { statusLabels } from '@/features/orders/types'

const variants: Record<OrderStatus, 'warning' | 'success' | 'secondary' | 'destructive' | 'outline'> = {
  PENDING: 'warning',
  PAID: 'success',
  PROCESSING: 'secondary',
  SHIPPED: 'secondary',
  DELIVERED: 'success',
  CANCELLED: 'destructive',
  RETURNED: 'outline',
  REFUNDED: 'outline',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge variant={variants[status] ?? 'outline'}>{statusLabels[status] ?? status}</Badge>
}
