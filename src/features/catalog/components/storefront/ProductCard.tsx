import type { ReactNode } from 'react'
import { PackageIcon } from 'lucide-react'
import { AddToCartButton } from '@/features/cart/components/AddToCartButton'
import { formatPrice } from '@/features/catalog/format'
import { stockLevel, textAttributes, type Product } from '@/features/catalog/types'
import { cn } from 'cn'

function ProductImage({ product }: { product: Product }) {
  if (product.imageUrl) {
    return <img src={product.imageUrl} alt={product.name} loading="lazy" className="size-full object-cover" />
  }
  return (
    <div className="grid size-full place-items-center bg-muted" aria-hidden>
      <PackageIcon className="size-12 text-foreground/15" strokeWidth={1.25} />
    </div>
  )
}

export function ProductCard({ product, categoryName }: { product: Product; categoryName: string }) {
  const level = stockLevel(product)
  const soldOut = level === 'out-of-stock'
  const attributes = textAttributes(product)

  return (
    <article className="group grid content-start gap-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg">
        <div className={cn('size-full transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none', soldOut && 'opacity-60')}>
          <ProductImage product={product} />
        </div>
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {soldOut && <Tag className="bg-white text-destructive">Sold out</Tag>}
          {level === 'low-stock' && <Tag className="bg-white text-warning">Only {product.stock} left</Tag>}
        </div>
      </div>
      <div className="grid gap-1">
        <p className="text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase">{categoryName}</p>
        <h3 className="leading-snug font-medium text-foreground">{product.name}</h3>
        {product.description && <p className="line-clamp-2 text-sm text-muted-foreground">{product.description}</p>}
        {attributes.length > 0 && (
          <p className="text-xs text-muted-foreground capitalize">{attributes.map((attribute) => attribute.value).join(' · ')}</p>
        )}
        <p className={cn('pt-1 text-sm font-medium tabular-nums', soldOut && 'text-muted-foreground line-through')}>
          {formatPrice(product.price)}
        </p>
      </div>
      <AddToCartButton product={product} />
    </article>
  )
}

function Tag({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={cn('rounded-full px-2.5 py-1 text-[0.7rem] font-medium shadow-xs', className)}>{children}</span>
  )
}
