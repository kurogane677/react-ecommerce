import { Controller, useForm } from 'react-hook-form'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { categorySchema, type CategoryFormData } from '@/features/catalog/schemas'
import { categoryOptions, categoryWithDescendants, type Category, type CategoryPayload } from '@/features/catalog/types'
import { zodResolver } from '@/lib/zodResolver'

// Base UI selects can't hold '' as a value, so "no parent" uses a sentinel
const TOP_LEVEL = 'none'

interface Props {
  // undefined = closed, null = creating a new category
  category: Category | null | undefined
  categories: Category[]
  busy: boolean
  // Shown inside the dialog, which covers the page's error banner
  error: string | null
  onSubmit: (payload: CategoryPayload) => void
  onClose: () => void
}

export function CategoryFormDialog({ category, categories, busy, error, onSubmit, onClose }: Props) {
  return (
    <Dialog open={category !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? 'Edit category' : 'Add category'}</DialogTitle>
          <DialogDescription>
            {category ? `Rename ${category.name} or move it under another category.` : 'Leave the parent empty for a top-level category.'}
          </DialogDescription>
        </DialogHeader>
        {/* Keyed so switching categories remounts the form; reset() leaves Base UI selects stale */}
        {category !== undefined && (
          <CategoryForm key={category?.id ?? 'new'} category={category} categories={categories} busy={busy} error={error} onSubmit={onSubmit} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function CategoryForm({ category, categories, busy, error, onSubmit }: Omit<Props, 'category' | 'onClose'> & { category: Category | null }) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: category?.name ?? '', parentId: category?.parentId ?? '' },
  })
  // A category can't move under itself or one of its own subcategories
  const excluded = category ? categoryWithDescendants(categories, category.id) : new Set<string>()
  const parentItems = [
    { value: TOP_LEVEL, label: 'None (top level)' },
    ...categoryOptions(categories).filter((option) => !excluded.has(option.value)),
  ]

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={handleSubmit((data) => onSubmit({ name: data.name, parentId: data.parentId || null }))}
    >
      <FormField id="category-name" label="Name" autoComplete="off" error={errors.name?.message} {...register('name')} />
      <div className="grid content-start gap-1.5">
        <Label htmlFor="category-parent">Parent category</Label>
        <Controller
          control={control}
          name="parentId"
          render={({ field }) => (
            <Select
              items={parentItems}
              value={field.value || TOP_LEVEL}
              onValueChange={(value) => field.onChange(!value || value === TOP_LEVEL ? '' : value)}
            >
              <SelectTrigger id="category-parent" className="w-full" onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {parentItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : category ? 'Save changes' : 'Add category'}</Button>
      </DialogFooter>
    </form>
  )
}
