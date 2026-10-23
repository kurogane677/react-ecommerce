import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import {
  AVAILABILITY_OPTIONS,
  PRICE_PRESETS,
  facetCounts,
  facetValues,
  uniqueSorted,
  type BrowseState,
} from '@/features/catalog/browse'
import type { Product } from '@/features/catalog/types'
import { cn } from 'cn'

interface Props {
  products: Product[]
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

function CheckboxOption({ label, count, checked, onToggle }: { label: string; count: number; checked: boolean; onToggle: () => void }) {
  const disabled = count === 0 && !checked
  return (
    <label className={cn('flex cursor-pointer items-center gap-2.5 text-sm', disabled && 'cursor-default opacity-45')}>
      <input type="checkbox" className="size-4 accent-primary" checked={checked} disabled={disabled} onChange={onToggle} />
      <span className="flex-1">{label}</span>
      <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
    </label>
  )
}

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value])

function parsePrice(value: string) {
  const digits = value.replace(/\D/g, '')
  return digits ? Number(digits) : null
}

export function BrowseFilters({ products, state, onChange }: Props) {
  const categories = uniqueSorted(products.map(facetValues.categories))
  const brands = uniqueSorted(products.map(facetValues.brands))
  const categoryCounts = facetCounts(products, state, 'categories', facetValues.categories)
  const brandCounts = facetCounts(products, state, 'brands', facetValues.brands)
  const availabilityCounts = facetCounts(products, state, 'availability', facetValues.availability)

  return (
    <div className="grid">
      <FilterGroup title="Category">
        {categories.map((category) => (
          <CheckboxOption
            key={category}
            label={category}
            count={categoryCounts.get(category) ?? 0}
            checked={state.categories.includes(category)}
            onToggle={() => onChange({ categories: toggle(state.categories, category) })}
          />
        ))}
      </FilterGroup>

      {/* A single-brand catalog gains nothing from a brand filter */}
      {brands.length > 1 && (
        <FilterGroup title="Brand">
          {brands.map((brand) => (
            <CheckboxOption
              key={brand}
              label={brand}
              count={brandCounts.get(brand) ?? 0}
              checked={state.brands.includes(brand)}
              onToggle={() => onChange({ brands: toggle(state.brands, brand) })}
            />
          ))}
        </FilterGroup>
      )}

      <FilterGroup title="Price">
        <div className="-mx-2.5 grid gap-1">
          {PRICE_PRESETS.map((preset) => {
            const selected = state.minPrice === preset.min && state.maxPrice === preset.max
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange(selected ? { minPrice: null, maxPrice: null } : { minPrice: preset.min, maxPrice: preset.max })}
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
            onChange={(event) => onChange({ minPrice: parsePrice(event.target.value) })}
          />
          <span className="text-muted-foreground">–</span>
          <Input
            aria-label="Maximum price"
            inputMode="numeric"
            placeholder="Max"
            className="bg-card"
            value={state.maxPrice ?? ''}
            onChange={(event) => onChange({ maxPrice: parsePrice(event.target.value) })}
          />
        </div>
      </FilterGroup>

      <FilterGroup title="Availability">
        {AVAILABILITY_OPTIONS.map((option) => (
          <CheckboxOption
            key={option.value}
            label={option.label}
            count={availabilityCounts.get(option.value) ?? 0}
            checked={state.availability.includes(option.value)}
            onToggle={() => onChange({ availability: toggle(state.availability, option.value) })}
          />
        ))}
      </FilterGroup>
    </div>
  )
}
