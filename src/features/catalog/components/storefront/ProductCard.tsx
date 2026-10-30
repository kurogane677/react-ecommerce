import { Link } from 'react-router'
import { PackageIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { AddToCartButton } from '@/features/cart/components/AddToCartButton'
import { formatPrice } from '@/features/catalog/format'
import { stockLevel, textAttributes, type Product } from '@/features/catalog/types'
import { cn } from 'cn'

function ProductImage({ product }: { product: Product }) {
  if (product.imageUrl) {
    return <img src={product.imageUrl} alt={product.name} loading="lazy" className="size-full object-cover" />
  }
  return (
    <div className="grid size-full place-items-center" aria-hidden>
      <PackageIcon className="size-12 text-foreground/15" strokeWidth={1.25} />
    </div>
  )
}

export function ProductCard({ product, categoryName }: { product: Product; categoryName: string }) {
  const level = stockLevel(product)
  const soldOut = level === 'out-of-stock'
  const attributes = textAttributes(product)

  return (
    <Card className="group gap-0 py-0 shadow-none transition-shadow hover:shadow-md hover:ring-foreground/15 motion-reduce:transition-none">
      {/* The title link is the one in the tab order; the image link is a bigger mouse/touch target */}
      <Link to={`/products/${product.id}`} tabIndex={-1} aria-hidden className="relative block aspect-[4/5] overflow-hidden bg-muted">
        <div className={cn('size-full transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none', soldOut && 'opacity-50 grayscale')}>
          <ProductImage product={product} />
        </div>
        {soldOut && <Badge className="absolute top-3 left-3">Sold out</Badge>}
        {level === 'low-stock' && (
          <Badge variant="outline" className="absolute top-3 left-3 bg-background">Only {product.stock} left</Badge>
        )}
      </Link>
      <CardContent className="grid flex-1 content-start gap-1 pt-4 pb-3">
        <p className="text-[0.7rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">{categoryName}</p>
        <h3 className="leading-snug font-medium text-pretty">
          <Link to={`/products/${product.id}`} className="underline-offset-4 hover:underline focus-visible:underline">{product.name}</Link>
        </h3>
        {attributes.length > 0 && (
          <p className="text-xs text-muted-foreground capitalize">{attributes.map((attribute) => attribute.value).join(' · ')}</p>
        )}
        <p className={cn('pt-1.5 text-base font-semibold tabular-nums', soldOut && 'text-muted-foreground line-through')}>
          {formatPrice(product.price)}
        </p>
      </CardContent>
      <CardFooter className="border-t-0 bg-transparent px-4 pt-0 pb-2">
        <div className="w-full"><AddToCartButton product={product} /></div>
      </CardFooter>
    </Card>
  )
}
