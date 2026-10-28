import type { Product } from '@/features/catalog/types'
import { LOW_STOCK_THRESHOLD } from '@/features/catalog/types'
import { chargedSubtotal, chargedTotal } from '@/features/checkout/charge'
import type { OrderStatus } from '@/features/checkout/types'
import type { OrderDetail } from '@/features/orders/types'

// The backend has no report endpoint, so the admin report is computed here from GET /orders/all
// (every order, not paged) and the active product list. Amounts follow charge.ts, i.e. what
// Midtrans actually charged.

// Orders whose payment went through; returned and refunded ones no longer count as revenue
const SOLD_STATUSES: OrderStatus[] = ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED']
export const isSold = (order: OrderDetail) => SOLD_STATUSES.includes(order.status)

export const reportRanges = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
] as const

export type ReportRange = (typeof reportRanges)[number]['value']

// Local calendar day, so a day matches the date people see on the order
const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function startOfDay(date: Date, offsetDays = 0) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  day.setDate(day.getDate() + offsetDays)
  return day
}

export interface Totals {
  revenue: number
  soldOrders: number
  placedOrders: number
  pendingOrders: number
  cancelledOrders: number
  // Revenue per sold order; null without sales
  averageOrder: number | null
}

function totals(orders: OrderDetail[]): Totals {
  const sold = orders.filter(isSold)
  const revenue = sold.reduce((sum, order) => sum + chargedTotal(order.items), 0)
  return {
    revenue,
    soldOrders: sold.length,
    placedOrders: orders.length,
    pendingOrders: orders.filter((order) => order.status === 'PENDING').length,
    cancelledOrders: orders.filter((order) => order.status === 'CANCELLED').length,
    averageOrder: sold.length ? revenue / sold.length : null,
  }
}

export interface DayRevenue {
  // YYYY-MM-DD, local time
  day: string
  date: Date
  revenue: number
  orders: number
}

export interface TopProduct {
  productId: string
  name: string
  sku: string
  quantity: number
  revenue: number
}

export interface SalesReport {
  totals: Totals
  // The same number of days just before the range, for the change figures
  previous: Totals
  days: DayRevenue[]
  topProducts: TopProduct[]
}

// The range ends today and counts today as one of its days; orders are placed by creation date
export function buildSalesReport(orders: OrderDetail[], rangeDays: number, now = new Date()): SalesReport {
  const start = startOfDay(now, -(rangeDays - 1))
  const previousStart = startOfDay(now, -(2 * rangeDays - 1))
  const inRange = orders.filter((order) => new Date(order.createdAt) >= start)
  const inPrevious = orders.filter((order) => {
    const created = new Date(order.createdAt)
    return created >= previousStart && created < start
  })

  const days: DayRevenue[] = Array.from({ length: rangeDays }, (_, index) => {
    const date = startOfDay(now, index - (rangeDays - 1))
    return { day: dayKey(date), date, revenue: 0, orders: 0 }
  })
  const byDay = new Map(days.map((day) => [day.day, day]))
  const products = new Map<string, TopProduct>()
  for (const order of inRange.filter(isSold)) {
    const day = byDay.get(dayKey(new Date(order.createdAt)))
    if (day) {
      day.revenue += chargedTotal(order.items)
      day.orders += 1
    }
    for (const item of order.items) {
      const entry = products.get(item.productId) ?? { productId: item.productId, name: item.productName, sku: item.sku, quantity: 0, revenue: 0 }
      entry.quantity += item.quantity
      entry.revenue += chargedSubtotal(item)
      products.set(item.productId, entry)
    }
  }

  return {
    totals: totals(inRange),
    previous: totals(inPrevious),
    days,
    topProducts: [...products.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue).slice(0, 5),
  }
}

// Lowest stock first; uses the catalog's display threshold
export const lowStockProducts = (products: Product[]) =>
  products.filter((product) => product.stock <= LOW_STOCK_THRESHOLD).sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name))

// Relative change against the previous period; null when there's nothing to compare with
export const change = (current: number, previous: number) => (previous === 0 ? null : (current - previous) / previous)
