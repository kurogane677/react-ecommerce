import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { PRICE_PRESETS, type BrowseState } from '@/features/catalog/browse'
import { categoryOptions, type Category } from '@/features/catalog/types'
import { cn } from 'cn'

interface Props {
  categories: Category[] | null
  state: BrowseState
  onChange: (patch: Partial<BrowseState>) => void
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-3 border-t py-5 first:border-t-0 first:pt-0">
      <legend className="float-left mb-3 w-full text-xs font-medium tracking-[0.08em] text-foreground uppercase">{title}</legend>
      {children}
    </fieldset>
  )
}

function parsePrice(value: string) {
  const digits = value.replace(/\D/g, '')
  return digits ? Number(digits) : null
}

// The backend filters one category at a time (exact match, children not included)
export function BrowseFilters({ categories, state, onChange }: Props) {
  const options = [{ value: '', label: 'All categories' }, ...categoryOptions(categories ?? [])]

  return (
    <div className="grid">
      <FilterGroup title="Category">
        {categories === null ? (
          <div className="grid gap-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-5 w-3/4" />)}</div>
        ) : (
          options.map((option) => (
            <label key={option.value || 'all'} className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="radio"
                name="catalog-category"
                className="size-4 accent-primary"
                checked={(state.categoryId ?? '') === option.value}
                onChange={() => onChange({ categoryId: option.value || null, page: 1 })}
              />
              <span className="flex-1">{option.label}</span>
            </label>
          ))
        )}
      </FilterGroup>

      <FilterGroup title="Price">
        <div className="-mx-2.5 grid gap-1">
          {PRICE_PRESETS.map((preset) => {
            const selected = state.minPrice === preset.min && state.maxPrice === preset.max
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange(selected ? { minPrice: null, maxPrice: null, page: 1 } : { minPrice: preset.min, maxPrice: preset.max, page: 1 })}
                className={cn(
                  'rounded-md px-2.5 py-1.5 text-left text-sm transition-colors',
                  selected ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted',
                )}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-2">
          <Input
            aria-label="Minimum price"
            inputMode="numeric"
            placeholder="Min"
            className="bg-card"
            value={state.minPrice ?? ''}
            onChange={(event) => onChange({ minPrice: parsePrice(event.target.value), page: 1 })}
          />
          <span className="text-muted-foreground">–</span>
          <Input
            aria-label="Maximum price"
            inputMode="numeric"
            placeholder="Max"
            className="bg-card"
            value={state.maxPrice ?? ''}
            onChange={(event) => onChange({ maxPrice: parsePrice(event.target.value), page: 1 })}
          />
        </div>
      </FilterGroup>
    </div>
  )
}
