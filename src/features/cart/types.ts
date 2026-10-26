// Mirrors CartItemResponse / CartSummaryResponse (Ecommerce.Application/Cart/CartDtos.cs)
export interface CartItem {
  id: string
  productId: string
  productName: string
  productSku: string
  unitPrice: number
  quantity: number
  subtotal: number
  // The product's current stock, so lines that can no longer be fulfilled can be flagged
  availableStock: number
  addedAt: string
}

export interface Cart {
  items: CartItem[]
  totalQuantity: number
  totalAmount: number
}

export const emptyCart: Cart = { items: [], totalQuantity: 0, totalAmount: 0 }

// POST /cart/items answers with the changed line only; this folds it into the summary
export function withItem(cart: Cart, item: CartItem): Cart {
  const exists = cart.items.some((line) => line.id === item.id)
  return summarize(exists ? cart.items.map((line) => (line.id === item.id ? item : line)) : [...cart.items, item])
}

export function withoutItem(cart: Cart, itemId: string): Cart {
  return summarize(cart.items.filter((line) => line.id !== itemId))
}

function summarize(items: CartItem[]): Cart {
  return {
    items,
    totalQuantity: items.reduce((sum, line) => sum + line.quantity, 0),
    totalAmount: items.reduce((sum, line) => sum + line.subtotal, 0),
  }
}

// Checkout fails for the whole cart if any line has more than the product's stock
export const exceedsStock = (line: CartItem) => line.quantity > line.availableStock
