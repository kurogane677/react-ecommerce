// Midtrans runs in its own tab while the page that started the payment waits for the result.

export interface PaymentTab {
  // false when the browser blocked the tab or it was closed, so the caller can redirect instead
  open(url: string): boolean
  close(): void
}

// Call straight from the click handler, before any await: browsers block window.open() once the
// click is no longer on the stack. The payment URL is filled in when the backend returns it.
export function openPaymentTab(): PaymentTab {
  const tab = window.open('', '_blank')
  if (tab) {
    // Midtrans' page can't reach back into this one
    tab.opener = null
    try {
      tab.document.title = 'Opening payment…'
      tab.document.body.textContent = 'Opening the payment page…'
    } catch {
      // Only cosmetic
    }
  }
  return {
    open(url) {
      if (!tab || tab.closed) return false
      tab.location.href = url
      return true
    },
    close() {
      tab?.close()
    },
  }
}

// When Midtrans sends its tab to the finish page, that tab passes the reported status on to the
// page waiting for the same payment, so it doesn't have to wait for the webhook to show a failure
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('payment-return')

interface PaymentReturn {
  orderId: string
  transactionStatus: string
}

export function announcePaymentReturn(message: PaymentReturn) {
  channel?.postMessage(message)
}

// Returns the unsubscribe function
export function onPaymentReturn(listener: (message: PaymentReturn) => void) {
  if (!channel) return () => {}
  const handle = (event: MessageEvent<PaymentReturn>) => listener(event.data)
  channel.addEventListener('message', handle)
  return () => channel.removeEventListener('message', handle)
}
