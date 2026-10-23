import type { ReactNode } from 'react'
import { BoxIcon, CpuIcon, FootprintsIcon, LampIcon, ShirtIcon, WatchIcon, type LucideIcon } from 'lucide-react'
import { formatPrice } from '@/features/catalog/format'
import { stockLevel, type Product } from '@/features/catalog/types'
import { cn } from 'cn'

// Stand-in artwork per category until products carry real photography
const placeholders: Record<string, { icon: LucideIcon; tone: string }> = {
  Apparel: { icon: ShirtIcon, tone: 'bg-[#EEECE7]' },
  Footwear: { icon: FootprintsIcon, tone: 'bg-[#E9ECEF]' },
  Accessories: { icon: WatchIcon, tone: 'bg-[#F0EBE6]' },
  Electronics: { icon: CpuIcon, tone: 'bg-[#E8EAEE]' },
  'Home & Living': { icon: LampIcon, tone: 'bg-[#ECEDE8]' },
}

function ProductImage({ product }: { product: Product }) {
  if (product.imageUrl) {
    return <img src={product.imageUrl} alt={product.name} loading="lazy" className="size-full object-cover" />
  }
  const { icon: Icon, tone } = placeholders[product.category] ?? { icon: BoxIcon, tone: 'bg-muted' }
  return (
    <div className={cn('grid size-full place-items-center', tone)} aria-hidden>
      <Icon className="size-12 text-[#20242D]/20" strokeWidth={1.25} />
    </div>
  )
}

export function ProductCard({ product }: { product: Product }) {
  const level = stockLevel(product)
  const soldOut = level === 'out-of-stock'

  return (
    <article className="group grid content-start gap-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg">
        <div className={cn('size-full transition-transform duration-300 group-hover:scale-[1.02]', soldOut && 'opacity-60')}>
          <ProductImage product={product} />
        </div>
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {soldOut && <Tag className="bg-white text-destructive">Sold out</Tag>}
          {level === 'low-stock' && <Tag className="bg-white text-warning">Only {product.stock} left</Tag>}
          {product.featured && !soldOut && <Tag className="bg-[#20242D] text-white">Featured</Tag>}
        </div>
      </div>
      <div className="grid gap-1">
        <p className="text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase">{product.brand}</p>
        <h3 className="leading-snug font-medium text-foreground">{product.name}</h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
        <p className={cn('pt-1 text-sm font-medium tabular-nums', soldOut && 'text-muted-foreground line-through')}>
          {formatPrice(product.price)}
        </p>
      </div>
    </article>
  )
}

function Tag({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={cn('rounded-full px-2.5 py-1 text-[0.7rem] font-medium shadow-xs', className)}>{children}</span>
  )
}
