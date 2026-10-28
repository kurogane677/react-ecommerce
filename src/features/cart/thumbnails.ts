import { useEffect, useState } from 'react'
import { catalogService } from '@/features/catalog/service'

// The cart response has no image, so each product's primary image is read separately. Kept for
// the whole session; null means the product has no image.
const cache = new Map<string, string | null>()

function cached(productIds: string[]) {
  return Object.fromEntries(productIds.filter((id) => cache.has(id)).map((id) => [id, cache.get(id) ?? null]))
}

// Product ID → image URL. Lookups run one at a time because of the backend's rate limit.
export function useProductThumbnails(productIds: string[]): Record<string, string | null> {
  const key = [...new Set(productIds)].sort().join(',')
  const [thumbnails, setThumbnails] = useState(() => cached(productIds))

  useEffect(() => {
    const ids = key ? key.split(',') : []
    let cancelled = false
    async function load() {
      for (const id of ids.filter((id) => !cache.has(id))) {
        try {
          const images = await catalogService.getImages(id)
          cache.set(id, (images.find((image) => image.isPrimary) ?? images[0])?.url ?? null)
        } catch {
          // Not cached, so the next visit tries again
        }
        if (cancelled) return
        setThumbnails(cached(ids))
      }
      // Covers products already looked up elsewhere
      if (!cancelled) setThumbnails(cached(ids))
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [key])

  return thumbnails
}
