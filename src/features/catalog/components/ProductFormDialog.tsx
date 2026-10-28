import { useState } from 'react'
import { Controller, useForm, type Control } from 'react-hook-form'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ImageQueue, ProductImageManager } from '@/features/catalog/components/ProductImages'
import { productSchema, type ProductFormData } from '@/features/catalog/schemas'
import { categoryOptions, type Category, type Product, type ProductPayload } from '@/features/catalog/types'
import { zodResolver } from '@/lib/zodResolver'

// Base UI selects can't hold '' as a value, so "no category" uses a sentinel
const NO_CATEGORY = 'none'

const emptyProduct: ProductFormData = {
  name: '',
  sku: '',
  categoryId: '',
  description: '',
  price: 0,
  stock: 0,
  isActive: true,
}

function toFormValues(product: Product): ProductFormData {
  return {
    name: product.name,
    sku: product.sku,
    categoryId: product.categoryId ?? '',
    description: product.description,
    price: product.price,
    stock: product.stock,
    isActive: product.isActive,
  }
}

interface Props {
  // undefined = closed, null = creating a new product
  product: Product | null | undefined
  categories: Category[]
  busy: boolean
  // Shown inside the dialog, which covers the page's error banner
  error: string | null
  // The key is generated once per opened form, so a double submit or retry creates one product.
  // newImages are only set when creating: they're uploaded once the product exists.
  onSubmit: (payload: ProductPayload, idempotencyKey: string, newImages: File[]) => Promise<boolean>
  // An existing product's images changed (saved right away, independent of the form)
  onImagesChange: () => void
  onClose: () => void
}

export function ProductFormDialog({ product, categories, busy, error, onSubmit, onImagesChange, onClose }: Props) {
  return (
    <Dialog open={product !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{product ? 'Edit product' : 'Add product'}</DialogTitle>
          <DialogDescription>
            {product ? `Update the details for ${product.sku}.` : 'New products are active and visible in the storefront right away.'}
          </DialogDescription>
        </DialogHeader>
        {/* Keyed so switching products remounts the form; reset() leaves Base UI selects stale */}
        {product !== undefined && (
          <ProductForm
            key={product?.id ?? 'new'}
            product={product}
            categories={categories}
            busy={busy}
            error={error}
            onSubmit={onSubmit}
            onImagesChange={onImagesChange}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ProductForm({
  product,
  categories,
  busy,
  error,
  onSubmit,
  onImagesChange,
}: Pick<Props, 'categories' | 'busy' | 'error' | 'onSubmit' | 'onImagesChange'> & { product: Product | null }) {
  const [idempotencyKey] = useState(() => crypto.randomUUID())
  const [newImages, setNewImages] = useState<File[]>([])
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: product ? toFormValues(product) : emptyProduct,
  })
  const categoryItems = [{ value: NO_CATEGORY, label: 'No category' }, ...categoryOptions(categories)]

  function submit(data: ProductFormData) {
    void onSubmit(
      {
        categoryId: data.categoryId || null,
        name: data.name,
        description: data.description || null,
        price: data.price,
        // Blank lets the backend generate a SKU (create) or keep the current one (update)
        sku: data.sku || null,
        stockQty: data.stock,
        isActive: data.isActive,
        // Attributes aren't editable here yet; keep whatever the product already has
        attributesJson: product?.attributesJson ?? null,
      },
      idempotencyKey,
      newImages,
    )
  }

  return (
    <form className="grid gap-4" noValidate onSubmit={handleSubmit(submit)}>
      <FormField id="product-name" label="Product name" error={errors.name?.message} {...register('name')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-1.5">
          <FormField
            id="product-sku"
            label="SKU (optional)"
            className="font-mono uppercase"
            autoComplete="off"
            spellCheck={false}
            // FormField spreads props last, so this must name the error itself when one shows
            aria-describedby={errors.sku ? 'product-sku-error' : 'product-sku-hint'}
            error={errors.sku?.message}
            {...register('sku')}
          />
          {!errors.sku && (
            <p id="product-sku-hint" className="text-xs text-muted-foreground">
              {product ? 'Leave blank to keep the current SKU.' : 'Leave blank to generate one from the name.'}
            </p>
          )}
        </div>
        <CategoryField control={control} items={categoryItems} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="product-price"
          label="Price (IDR)"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          error={errors.price?.message}
          {...register('price', { valueAsNumber: true })}
        />
        <FormField
          id="product-stock"
          label="Stock"
          type="number"
          inputMode="numeric"
          min={0}
          error={errors.stock?.message}
          {...register('stock', { valueAsNumber: true })}
        />
      </div>
      <div className="grid content-start gap-1.5">
        <Label htmlFor="product-description">Description</Label>
        <textarea
          id="product-description"
          rows={3}
          className="w-full min-w-0 resize-none rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? 'product-description-error' : undefined}
          {...register('description')}
        />
        {errors.description && <p id="product-description-error" className="text-sm text-destructive">{errors.description.message}</p>}
      </div>
      {product ? (
        <ProductImageManager productId={product.id} initialImages={product.images} onChange={onImagesChange} />
      ) : (
        <ImageQueue files={newImages} onChange={setNewImages} />
      )}
      {/* The backend only accepts isActive on update, and its listing hides inactive products */}
      {product && (
        <div className="grid gap-1">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" {...register('isActive')} />
            Active (visible in the storefront)
          </label>
          <p className="pl-6 text-xs text-muted-foreground">
            Inactive products also disappear from this admin list, and there's no way to find them again here yet.
          </p>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : product ? 'Save changes' : 'Add product'}</Button>
      </DialogFooter>
    </form>
  )
}

function CategoryField({ control, items }: { control: Control<ProductFormData>; items: { value: string; label: string }[] }) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor="product-category">Category</Label>
      <Controller
        control={control}
        name="categoryId"
        render={({ field }) => (
          <Select
            items={items}
            value={field.value || NO_CATEGORY}
            onValueChange={(value) => field.onChange(!value || value === NO_CATEGORY ? '' : value)}
          >
            <SelectTrigger id="product-category" className="w-full" onBlur={field.onBlur}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {items.map((item) => (
                <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </div>
  )
}
