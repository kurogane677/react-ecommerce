// Mirrors CheckoutOrderResponse (Ecommerce.Application/Checkout/CheckoutDtos.cs). The status is
// the backend's STATUS enum; checkout and payments only use PENDING, PAID and CANCELLED so far.
export type OrderStatus = 'PENDING' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED' | 'REFUNDED'

export interface OrderItem {
  id: string
  productId: string
  productName: string
  sku: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface Order {
  id: string
  userId: string
  shippingAddressId: string | null
  status: OrderStatus
  totalAmount: number
  items: OrderItem[]
  createdAt: string
}

// PaymentResponse from /orders/{orderId}/payments (Ecommerce.Application/Payments)
export interface OrderPayment {
  id: string
  orderId: string
  method: string
  amount: number
  status: OrderStatus
  snapToken: string | null
  // Only set right after starting a payment; the payment list answers null
  redirectUrl: string | null
  transactionRef: string | null
  paidAt: string | null
  createdAt: string
}
