import { Controller, useForm, type Control } from 'react-hook-form'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { productSchema, type ProductFormData } from '@/features/catalog/schemas'
import { PRODUCT_CATEGORIES, type Product, type ProductPayload } from '@/features/catalog/types'
import { zodResolver } from '@/lib/zodResolver'

const statusItems = [
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
]

const categoryItems = PRODUCT_CATEGORIES.map((category) => ({ value: category, label: category }))

const emptyProduct: ProductFormData = {
  name: '',
  sku: '',
  brand: '',
  category: '',
  description: '',
  featured: false,
  price: 0,
  stock: 0,
  lowStockThreshold: 10,
  status: 'draft',
}

interface Props {
  // undefined = closed, null = creating a new product
  product: Product | null | undefined
  busy: boolean
  onSubmit: (payload: ProductPayload) => Promise<boolean>
  onClose: () => void
}

export function ProductFormDialog({ product, busy, onSubmit, onClose }: Props) {
  return (
    <Dialog open={product !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{product ? 'Edit product' : 'Add product'}</DialogTitle>
          <DialogDescription>
            {product ? `Update the details for ${product.sku}.` : 'New products start as drafts until you publish them.'}
          </DialogDescription>
        </DialogHeader>
        {/* Keyed so switching products remounts the form; reset() leaves Base UI selects stale */}
        {product !== undefined && <ProductForm key={product?.id ?? 'new'} product={product} busy={busy} onSubmit={onSubmit} />}
      </DialogContent>
    </Dialog>
  )
}

function ProductForm({ product, busy, onSubmit }: Pick<Props, 'busy' | 'onSubmit'> & { product: Product | null }) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: product ?? emptyProduct,
  })

  return (
    <form
      className="grid gap-4"
      noValidate
      // Tags and image aren't editable here yet, so keep whatever the product already has
      onSubmit={handleSubmit((data) => void onSubmit({ tags: product?.tags ?? [], imageUrl: product?.imageUrl ?? null, ...data }))}
    >
      <FormField id="product-name" label="Product name" error={errors.name?.message} {...register('name')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="product-sku" label="SKU" className="uppercase" error={errors.sku?.message} {...register('sku')} />
        <FormField id="product-brand" label="Brand" error={errors.brand?.message} {...register('brand')} />
        <SelectField
          id="product-category"
          label="Category"
          placeholder="Select category"
          items={categoryItems}
          control={control}
          name="category"
          error={errors.category?.message}
        />
        <SelectField id="product-status" label="Status" items={statusItems} control={control} name="status" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          id="product-price"
          label="Price (IDR)"
          type="number"
          inputMode="numeric"
          min={0}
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
        <FormField
          id="product-threshold"
          label="Low stock threshold"
          type="number"
          inputMode="numeric"
          min={0}
          error={errors.lowStockThreshold?.message}
          {...register('lowStockThreshold', { valueAsNumber: true })}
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
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-primary" {...register('featured')} />
        Feature this product in the storefront
      </label>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={busy}>{product ? 'Save changes' : 'Add product'}</Button>
      </DialogFooter>
    </form>
  )
}

interface SelectFieldProps {
  id: string
  label: string
  name: 'category' | 'status'
  items: { value: string; label: string }[]
  control: Control<ProductFormData>
  placeholder?: string
  error?: string
}

function SelectField({ id, label, name, items, control, placeholder, error }: SelectFieldProps) {
  const errorId = `${id}-error`
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select items={items} value={field.value || null} onValueChange={(value) => field.onChange(value ?? '')}>
            <SelectTrigger
              id={id}
              className="w-full"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              onBlur={field.onBlur}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {items.map((item) => (
                <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      {error && <p id={errorId} className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
