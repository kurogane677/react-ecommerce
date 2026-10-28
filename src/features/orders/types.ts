import type { OrderItem, OrderStatus } from '@/features/checkout/types'

// Mirrors OrderResponse (Ecommerce.Application/Order/OrderDtos.cs): GET /orders, /orders/all, /orders/{id}

export interface OrderShippingAddress {
  id: string
  label: string | null
  line1: string
  line2: string | null
  city: string
  state: string | null
  postalCode: string | null
  country: string
}

export interface OrderPaymentSummary {
  id: string
  method: string
  amount: number
  status: OrderStatus
  transactionRef: string | null
  paidAt: string | null
}

export interface OrderDetail {
  id: string
  userId: string
  status: OrderStatus
  totalAmount: number
  createdAt: string
  updatedAt: string | null
  shippingAddress: OrderShippingAddress | null
  items: OrderItem[]
  payments: OrderPaymentSummary[]
}

export const statusLabels: Record<OrderStatus, string> = {
  PENDING: 'Awaiting payment',
  PAID: 'Paid',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURNED: 'Returned',
  REFUNDED: 'Refunded',
}

// Filters on the order list; the backend's status filter is case-sensitive and the list isn't
// paged, so the pages fetch everything once and filter here
export const orderFilters = [
  { value: 'all', label: 'All' },
  { value: 'PENDING', label: 'Awaiting payment' },
  { value: 'PAID', label: 'Paid' },
  { value: 'CANCELLED', label: 'Cancelled' },
] as const

export type OrderFilter = (typeof orderFilters)[number]['value']

export const matchesFilter = (order: OrderDetail, filter: OrderFilter) => filter === 'all' || order.status === filter

// Short reference shown to people; the full ID is a GUID
export const orderNumber = (id: string) => id.slice(0, 8).toUpperCase()

export function formatAddress(address: OrderShippingAddress) {
  return [address.line1, address.line2, address.city, [address.state, address.postalCode].filter(Boolean).join(' '), address.country]
    .filter(Boolean)
    .join(', ')
}
