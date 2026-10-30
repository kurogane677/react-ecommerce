import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { BanIcon, CircleAlertIcon, CircleCheckIcon, PackageSearchIcon, TriangleAlertIcon } from 'lucide-react'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Button, buttonVariants } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductPurchase } from '@/features/cart/components/ProductPurchase'
import { ProductCard } from '@/features/catalog/components/storefront/ProductCard'
import { ProductGallery } from '@/features/catalog/components/storefront/ProductGallery'
import { formatNumber, formatPrice } from '@/features/catalog/format'
import { useCategories, useProduct, useProducts } from '@/features/catalog/hooks'
import { categoryLabel, stockLevel, type Category, type Product } from '@/features/catalog/types'
import { cn } from 'cn'

const RELATED_COUNT = 4

// "weightKg" → "Weight (kg)"; attributes are free-form JSON, so keys are humanized generically
function attributeLabel(key: string) {
  const unit = key.match(/(Kg|G|Cm|Mm|Ml|L)$/)?.[1]
  const name = (unit ? key.slice(0, -unit.length) : key).replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim()
  const label = name.charAt(0).toUpperCase() + name.slice(1)
  return unit ? `${label} (${unit.toLowerCase()})` : label
}

function attributeValue(value: unknown) {
  if (typeof value === 'number') return formatNumber(value)
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'string') return value
  return JSON.stringify(value)
}

function StockStatus({ product }: { product: Product }) {
  if (!product.isActive) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <BanIcon className="size-4" aria-hidden /> No longer available
      </p>
    )
  }
  const level = stockLevel(product)
  if (level === 'out-of-stock') {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <CircleAlertIcon className="size-4" aria-hidden /> Sold out
      </p>
    )
  }
  return (
    <p className="flex items-center gap-2 text-sm font-medium">
      {level === 'low-stock' ? (
        <><TriangleAlertIcon className="size-4" aria-hidden /> Only {formatNumber(product.stock)} left</>
      ) : (
        <><CircleCheckIcon className="size-4" aria-hidden /> In stock</>
      )}
    </p>
  )
}

function ProductInfo({ product, categories }: { product: Product; categories: Category[] }) {
  const unavailable = !product.isActive || product.stock <= 0
  const details = [
    { label: 'SKU', value: product.sku, mono: true },
    ...(product.categoryId ? [{ label: 'Category', value: categoryLabel(categories, product.categoryId), mono: false }] : []),
    ...Object.entries(product.attributes)
      .filter(([, value]) => value !== null && value !== '')
      .map(([key, value]) => ({ label: attributeLabel(key), value: attributeValue(value), mono: false })),
  ]

  return (
    <div className="grid content-start gap-6 lg:sticky lg:top-24">
      <div className="grid gap-3">
        {product.categoryId && (
          <Link
            to={`/catalog?category=${product.categoryId}`}
            className="w-fit text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase underline-offset-4 hover:text-foreground hover:underline"
          >
            {categoryLabel(categories, product.categoryId)}
          </Link>
        )}
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{product.name}</h1>
        <p className={cn('text-2xl font-semibold tabular-nums', unavailable && 'text-muted-foreground')}>{formatPrice(product.price)}</p>
        <StockStatus product={product} />
      </div>

      <Separator />

      {product.isActive ? (
        <ProductPurchase product={product} />
      ) : (
        <div className="grid gap-3 rounded-xl bg-muted p-4 text-sm">
          <p>This product has been taken off the shop and can't be ordered.</p>
          <Link to="/catalog" className={cn(buttonVariants({ variant: 'outline' }), 'h-10 w-fit rounded-full px-5')}>Browse the shop</Link>
        </div>
      )}

      {product.description && (
        <section className="grid gap-2" aria-labelledby="product-description">
          <h2 id="product-description" className="text-sm font-semibold">Description</h2>
          <p className="max-w-prose leading-relaxed whitespace-pre-line text-muted-foreground">{product.description}</p>
        </section>
      )}

      <section className="grid gap-2" aria-labelledby="product-details">
        <h2 id="product-details" className="text-sm font-semibold">Details</h2>
        <dl className="divide-y rounded-xl border text-sm">
          {details.map((detail) => (
            <div key={detail.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-4 py-3">
              <dt className="text-muted-foreground">{detail.label}</dt>
              <dd className={cn('[overflow-wrap:anywhere]', detail.mono ? 'font-mono text-xs leading-5' : 'capitalize')}>{detail.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}

// Other active products in the same category (the backend matches that category only, not its children)
function RelatedProducts({ product, categories }: { product: Product; categories: Category[] }) {
  const { page, loading } = useProducts({ categoryId: product.categoryId ?? undefined, limit: RELATED_COUNT + 1 })
  const related = (page?.items ?? []).filter((item) => item.id !== product.id).slice(0, RELATED_COUNT)

  if (!loading && related.length === 0) return null
  return (
    <section className="grid gap-6 border-t pt-12" aria-labelledby="related-products">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="related-products" className="text-2xl font-semibold tracking-tight">More from this category</h2>
        <Link to={`/catalog?category=${product.categoryId}`} className="text-sm font-medium underline-offset-4 hover:underline">View all</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4" aria-busy={loading}>
        {loading && !page
          ? Array.from({ length: RELATED_COUNT }, (_, index) => <Skeleton key={index} className="aspect-[4/5] rounded-xl" />)
          : related.map((item) => <ProductCard key={item.id} product={item} categoryName={categoryLabel(categories, item.categoryId)} />)}
      </div>
    </section>
  )
}

function DetailSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-16" aria-busy="true" aria-label="Loading product">
      <Skeleton className="aspect-[4/5] rounded-2xl" />
      <div className="grid content-start gap-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-12 w-full rounded-full" />
        <Skeleton className="mt-4 h-32 w-full" />
      </div>
    </div>
  )
}

function NotFound() {
  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-3 py-16 text-center">
      <PackageSearchIcon className="size-10 text-muted-foreground" aria-hidden />
      <h1 className="text-2xl font-semibold tracking-tight">Product not found</h1>
      <p className="text-sm text-muted-foreground">The link may be wrong, or the product has been removed.</p>
      <Link to="/catalog" className={cn(buttonVariants(), 'mt-2 h-10 rounded-full px-5')}>Back to the shop</Link>
    </div>
  )
}

export default function ProductDetailPage() {
  const { id = '' } = useParams()
  const { product, loading, error, retry } = useProduct(id)
  const { categories } = useCategories()
  const allCategories = categories ?? []

  useEffect(() => {
    if (!product) return
    const previous = document.title
    document.title = product.name
    return () => {
      document.title = previous
    }
  }, [product])

  return (
    <main className="mx-auto grid w-full max-w-7xl content-start gap-8 px-4 pt-6 pb-20 sm:px-6 lg:gap-10 lg:px-8 lg:pt-10">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/catalog" />}>Shop</BreadcrumbLink>
          </BreadcrumbItem>
          {product?.categoryId && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link to={`/catalog?category=${product.categoryId}`} />}>
                  {categoryLabel(allCategories, product.categoryId)}
                </BreadcrumbLink>
              </BreadcrumbItem>
            </>
          )}
          {product && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate">{product.name}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>

      {loading ? (
        <DetailSkeleton />
      ) : error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 p-4 text-sm text-destructive">
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={retry}>Retry</Button>
        </div>
      ) : !product ? (
        <NotFound />
      ) : (
        <>
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
            <ProductGallery product={product} dimmed={!product.isActive || product.stock <= 0} />
            <ProductInfo product={product} categories={allCategories} />
          </div>
          {product.isActive && product.categoryId && <RelatedProducts key={product.id} product={product} categories={allCategories} />}
        </>
      )}
    </main>
  )
}
