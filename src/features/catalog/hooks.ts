import { useEffect, useState } from 'react'
import { errorMessage } from '@/lib/errorMessage'
import { catalogService } from './service'
import type { Category, Page, Product, ProductQuery } from './types'

// Typing in search or price fields changes the query on every keystroke; waiting a moment keeps
// requests well under the backend's 5 req/s per-endpoint limit
const DEBOUNCE_MS = 300

interface Loaded {
  key: string
  page: Page<Product> | null
  error: string | null
}

// Server-paged products for a query. `reloadKey` refetches the same query (e.g. after a change).
export function useProducts(query: ProductQuery, reloadKey = 0) {
  const key = JSON.stringify([query, reloadKey])
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    let cancelled = false
    const [nextQuery] = JSON.parse(key) as [ProductQuery]
    const timer = setTimeout(() => {
      catalogService
        .getProducts(nextQuery)
        .then((page) => !cancelled && setLoaded({ key, page, error: null }))
        .catch((err) => !cancelled && setLoaded({ key, page: null, error: errorMessage(err) }))
    }, DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [key])

  const settled = loaded?.key === key
  return {
    // The previous page stays visible while the next one loads, so results don't flash
    page: loaded?.page ?? null,
    loading: !settled,
    error: settled ? loaded.error : null,
  }
}

interface LoadedProduct {
  key: string
  // null: the product doesn't exist
  product: Product | null
  error: string | null
}

// One product by id; `retry` refetches after an error
export function useProduct(id: string) {
  const [reloadKey, setReloadKey] = useState(0)
  const key = `${id}:${reloadKey}`
  const [loaded, setLoaded] = useState<LoadedProduct | null>(null)

  useEffect(() => {
    let cancelled = false
    catalogService
      .getProduct(id)
      .then((product) => !cancelled && setLoaded({ key, product, error: null }))
      .catch((err) => !cancelled && setLoaded({ key, product: null, error: errorMessage(err) }))
    return () => {
      cancelled = true
    }
  }, [id, key])

  const settled = loaded?.key === key
  return {
    product: settled ? loaded.product : null,
    loading: !settled,
    error: settled ? loaded.error : null,
    retry: () => setReloadKey((current) => current + 1),
  }
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    catalogService
      .getCategories()
      .then((next) => !cancelled && setCategories(next))
      .catch((err) => !cancelled && setError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function retry() {
    setError(null)
    setReloadKey((key) => key + 1)
  }

  return { categories, error, retry }
}
