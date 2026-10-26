import { SearchIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { defaultFilters, hasActiveFilters, type CatalogFilters } from '@/features/catalog/filters'
import { categoryOptions, type Category } from '@/features/catalog/types'

interface Props {
  filters: CatalogFilters
  categories: Category[]
  onChange: (filters: CatalogFilters) => void
}

export function CatalogToolbar({ filters, categories, onChange }: Props) {
  const update = (patch: Partial<CatalogFilters>) => onChange({ ...filters, ...patch })
  const categoryItems = [{ value: 'all', label: 'All categories' }, ...categoryOptions(categories)]

  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <div className="relative lg:max-w-xs lg:flex-1">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search products"
          placeholder="Whole word or exact SKU"
          className="h-9 bg-card pl-8"
          value={filters.search}
          onChange={(event) => update({ search: event.target.value })}
        />
      </div>
      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Select items={categoryItems} value={filters.categoryId} onValueChange={(categoryId) => update({ categoryId: categoryId ?? 'all' })}>
          <SelectTrigger aria-label="Category" className="h-9 w-full bg-card sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {categoryItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasActiveFilters(filters) && (
          <Button variant="ghost" className="h-9" onClick={() => onChange(defaultFilters)}>
            <XIcon data-icon="inline-start" /> Clear
          </Button>
        )}
      </div>
    </div>
  )
}
