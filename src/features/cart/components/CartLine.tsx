import { useState } from 'react'
import { MinusIcon, PackageIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCart } from '@/features/cart/CartContext'
import { exceedsStock, type CartItem } from '@/features/cart/types'
import { formatPrice } from '@/features/catalog/format'
import { chargedSubtotal, chargedUnitPrice } from '@/features/checkout/charge'
import { cn } from 'cn'

// One line per product. Changes go straight to the backend, one at a time per line.
// imageUrl comes from useProductThumbnails, since the cart response has no image.
export function CartLine({ line, imageUrl }: { line: CartItem; imageUrl?: string | null }) {
  const { updateQuantity, removeItem } = useCart()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imageFailed, setImageFailed] = useState(false)
  const soldOut = line.availableStock <= 0
  const tooMany = exceedsStock(line)

  async function change(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className={cn('grid grid-cols-[4rem_1fr] gap-x-4 gap-y-3 py-5 sm:grid-cols-[5rem_1fr_auto]', busy && 'opacity-70')}>
      <div className="row-span-2 grid aspect-square place-items-center overflow-hidden rounded-lg bg-muted sm:row-span-1" aria-hidden>
        {imageUrl && !imageFailed ? (
          <img src={imageUrl} alt="" className="size-full object-cover" onError={() => setImageFailed(true)} />
        ) : (
          <PackageIcon className="size-7 text-foreground/20" strokeWidth={1.25} />
        )}
      </div>
      <div className="grid content-start gap-1">
        <h3 className="leading-snug font-medium">{line.productName}</h3>
        <p className="text-xs text-muted-foreground">SKU {line.productSku}</p>
        <p className="text-sm text-muted-foreground tabular-nums">{formatPrice(chargedUnitPrice(line.unitPrice))} each</p>
        {soldOut ? (
          <p className="text-sm text-destructive">Sold out. Remove it to check out.</p>
        ) : (
          tooMany && <p className="text-sm text-destructive">Only {line.availableStock} left. Lower the quantity to check out.</p>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      <div className="col-start-2 flex items-center justify-between gap-4 sm:col-start-3 sm:grid sm:content-start sm:justify-items-end">
        <p className="font-semibold tabular-nums sm:order-last">{formatPrice(chargedSubtotal(line))}</p>
        <div className="flex items-center gap-1">
          <div className="flex items-center rounded-full border p-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              aria-label={`Decrease quantity of ${line.productName}`}
              disabled={busy || line.quantity <= 1}
              onClick={() => void change(() => updateQuantity(line.id, line.quantity - 1))}
            >
              <MinusIcon />
            </Button>
            <output className="w-8 text-center text-sm tabular-nums" aria-label={`Quantity of ${line.productName}`}>{line.quantity}</output>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              aria-label={`Increase quantity of ${line.productName}`}
              disabled={busy || line.quantity >= line.availableStock}
              onClick={() => void change(() => updateQuantity(line.id, line.quantity + 1))}
            >
              <PlusIcon />
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${line.productName}`}
            disabled={busy}
            onClick={() => void change(() => removeItem(line.id))}
          >
            <Trash2Icon />
          </Button>
        </div>
      </div>
    </li>
  )
}
