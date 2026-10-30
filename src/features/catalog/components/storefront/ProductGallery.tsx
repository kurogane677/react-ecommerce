import { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, PackageIcon } from 'lucide-react'
import type { Product } from '@/features/catalog/types'
import { cn } from 'cn'

function Placeholder({ className }: { className?: string }) {
  return (
    <div className="grid size-full place-items-center" aria-hidden>
      <PackageIcon className={cn('text-foreground/15', className)} strokeWidth={1.25} />
    </div>
  )
}

// Main image with previous/next controls and a thumbnail strip; starts on the primary image
export function ProductGallery({ product, dimmed }: { product: Product; dimmed?: boolean }) {
  const { images } = product
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // Images that failed to load (e.g. *.r2.dev blocked by the ISP's DNS) fall back to the placeholder
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set())

  const primaryIndex = Math.max(0, images.findIndex((image) => image.isPrimary))
  const selectedIndex = images.findIndex((image) => image.id === selectedId)
  const index = selectedIndex >= 0 ? selectedIndex : primaryIndex
  const current = images[index]
  const many = images.length > 1

  const markFailed = (id: string) => setFailed((previous) => new Set(previous).add(id))
  const show = (next: number) => setSelectedId(images[(next + images.length) % images.length].id)

  return (
    <div className="grid gap-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-muted">
        <div className={cn('size-full', dimmed && 'opacity-50 grayscale')}>
          {current && !failed.has(current.id) ? (
            <img
              key={current.id}
              src={current.url}
              alt={many ? `${product.name}, image ${index + 1} of ${images.length}` : product.name}
              fetchPriority="high"
              className="size-full object-cover"
              onError={() => markFailed(current.id)}
            />
          ) : (
            <Placeholder className="size-20" />
          )}
        </div>
        {many && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => show(index - 1)}
              className="absolute top-1/2 left-3 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-background/90 shadow-sm transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <ChevronLeftIcon className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => show(index + 1)}
              className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-background/90 shadow-sm transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <ChevronRightIcon className="size-5" aria-hidden />
            </button>
            <p className="absolute right-3 bottom-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium tabular-nums" aria-hidden>
              {index + 1} / {images.length}
            </p>
          </>
        )}
      </div>

      {many && (
        <ul className="grid grid-cols-5 gap-2 sm:gap-3" aria-label="Product images">
          {images.map((image, position) => (
            <li key={image.id}>
              <button
                type="button"
                aria-label={`Show image ${position + 1} of ${images.length}`}
                aria-current={position === index}
                onClick={() => setSelectedId(image.id)}
                className={cn(
                  'block aspect-square w-full cursor-pointer overflow-hidden rounded-lg bg-muted ring-offset-2 ring-offset-background transition focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                  position === index ? 'ring-2 ring-foreground' : 'opacity-70 hover:opacity-100',
                )}
              >
                {failed.has(image.id) ? (
                  <Placeholder className="size-6" />
                ) : (
                  <img src={image.url} alt="" loading="lazy" className="size-full object-cover" onError={() => markFailed(image.id)} />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
