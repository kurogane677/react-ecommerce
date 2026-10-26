import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ShoppingBagIcon } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useCart } from '@/features/cart/CartContext'
import { CartLine } from '@/features/cart/components/CartLine'
import { exceedsStock } from '@/features/cart/types'
import { formatPrice } from '@/features/catalog/format'

export default function CartPage() {
  const { cart, error, reload, clear } = useCart()
  const navigate = useNavigate()
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearError, setClearError] = useState<string | null>(null)

  async function clearCart() {
    setClearError(null)
    try {
      await clear()
    } catch (err) {
      setClearError((err as Error).message)
    }
    setConfirmClear(false)
  }

  if (error) {
    return (
      <main className="mx-auto grid w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Card className="ring-destructive/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 text-destructive">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={reload}>Retry</Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  if (!cart) {
    return (
      <main className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_20rem] lg:px-8" aria-busy>
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </main>
    )
  }

  if (cart.items.length === 0) {
    return (
      <main className="mx-auto grid w-full max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid justify-items-center gap-3 text-center">
          <ShoppingBagIcon className="size-10 text-muted-foreground" strokeWidth={1.25} aria-hidden />
          <h1 className="font-serif text-2xl font-medium tracking-tight">Your cart is empty</h1>
          <p className="max-w-sm text-sm text-muted-foreground">Browse the collection and add something you like.</p>
          <Link to="/catalog" className={buttonVariants({ className: 'mt-2 h-9 px-4' })}>Browse the catalog</Link>
        </div>
      </main>
    )
  }

  const blocked = cart.items.some(exceedsStock)

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="font-serif text-3xl font-medium tracking-tight">Cart</h1>
          <p className="text-sm text-muted-foreground">
            {cart.totalQuantity} {cart.totalQuantity === 1 ? 'item' : 'items'}
          </p>
        </div>
        <Button variant="ghost" className="h-9 text-muted-foreground" onClick={() => setConfirmClear(true)}>Clear cart</Button>
      </header>

      {clearError && <p role="alert" className="text-sm text-destructive">{clearError}</p>}

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <section aria-label="Items">
          <ul className="divide-y border-y">
            {cart.items.map((line) => <CartLine key={line.id} line={line} />)}
          </ul>
        </section>

        <aside aria-label="Order summary" className="grid gap-4 rounded-xl bg-card p-5 ring-1 ring-border lg:sticky lg:top-6">
          <h2 className="font-medium">Order summary</h2>
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular-nums">{formatPrice(cart.totalAmount)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t pt-3 text-base font-medium">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatPrice(cart.totalAmount)}</dd>
            </div>
          </dl>
          <Button className="h-10" disabled={blocked} onClick={() => navigate('/checkout')}>Checkout</Button>
          {blocked && <p className="text-xs text-destructive">Fix the highlighted items to continue.</p>}
          <Link to="/catalog" className="text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Continue shopping
          </Link>
        </aside>
      </div>

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear your cart?</AlertDialogTitle>
            <AlertDialogDescription>All {cart.totalQuantity} items will be removed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => void clearCart()}>Clear cart</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
