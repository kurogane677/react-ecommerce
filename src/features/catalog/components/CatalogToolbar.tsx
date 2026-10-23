import { SearchIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { defaultFilters, hasActiveFilters, type CatalogFilters } from '@/features/catalog/filters'
import { PRODUCT_CATEGORIES, stockLabels } from '@/features/catalog/types'

const categoryItems = [{ value: 'all', label: 'All categories' }, ...PRODUCT_CATEGORIES.map((value) => ({ value, label: value }))]

const statusItems = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
]

const stockItems = [
  { value: 'all', label: 'All inventory' },
  ...Object.entries(stockLabels).map(([value, label]) => ({ value, label })),
]

interface Props {
  filters: CatalogFilters
  onChange: (filters: CatalogFilters) => void
}

function FilterSelect({ label, items, value, onChange }: {
  label: string
  items: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Select items={items} value={value} onValueChange={(next) => onChange(next ?? 'all')}>
      <SelectTrigger aria-label={label} className="h-9 w-full bg-card sm:w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function CatalogToolbar({ filters, onChange }: Props) {
  const update = (patch: Partial<CatalogFilters>) => onChange({ ...filters, ...patch })

  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <div className="relative lg:max-w-xs lg:flex-1">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search products"
          placeholder="Search name, SKU or brand"
          className="h-9 bg-card pl-8"
          value={filters.search}
          onChange={(event) => update({ search: event.target.value })}
        />
      </div>
      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <FilterSelect label="Category" items={categoryItems} value={filters.category} onChange={(category) => update({ category })} />
        <FilterSelect
          label="Status"
          items={statusItems}
          value={filters.status}
          onChange={(status) => update({ status: status as CatalogFilters['status'] })}
        />
        <FilterSelect
          label="Inventory"
          items={stockItems}
          value={filters.stock}
          onChange={(stock) => update({ stock: stock as CatalogFilters['stock'] })}
        />
        {hasActiveFilters(filters) && (
          <Button variant="ghost" className="h-9" onClick={() => onChange(defaultFilters)}>
            <XIcon data-icon="inline-start" /> Clear
          </Button>
        )}
      </div>
    </div>
  )
}
