import { useId, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { PRICE_PRESETS, type BrowseState } from '@/features/catalog/browse'
import { categoryOptions, type Category } from '@/features/catalog/types'

// Base UI radio values can't be '', so "all categories" uses a sentinel
const ALL = 'all'

interface Props {
  categories: Category[] | null
  state: BrowseState
  onChange: (patch: Partial<BrowseState>) => void
}

function FilterGroup({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-4">
      <h2 id={id} className="text-[0.7rem] font-semibold tracking-[0.12em] uppercase">{title}</h2>
      {children}
    </section>
  )
}

function parsePrice(value: string) {
  const digits = value.replace(/\D/g, '')
  return digits ? Number(digits) : null
}

// The backend filters one category at a time (exact match, children not included)
export function BrowseFilters({ categories, state, onChange }: Props) {
  const id = useId()
  const options = [{ value: ALL, label: 'All categories' }, ...categoryOptions(categories ?? [])]

  return (
    <div className="grid gap-6">
      <FilterGroup id={`${id}-category`} title="Category">
        {categories === null ? (
          <div className="grid gap-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-5 w-3/4" />)}</div>
        ) : (
          <RadioGroup
            aria-labelledby={`${id}-category`}
            value={state.categoryId ?? ALL}
            onValueChange={(value) => onChange({ categoryId: value === ALL ? null : String(value), page: 1 })}
            className="gap-3"
          >
            {options.map((option) => (
              <Label key={option.value} className="cursor-pointer font-normal text-muted-foreground has-data-checked:font-medium has-data-checked:text-foreground">
                <RadioGroupItem value={option.value} />
                {option.label}
              </Label>
            ))}
          </RadioGroup>
        )}
      </FilterGroup>

      <Separator />

      <FilterGroup id={`${id}-price`} title="Price">
        <div className="flex flex-wrap gap-2">
          {PRICE_PRESETS.map((preset) => {
            const selected = state.minPrice === preset.min && state.maxPrice === preset.max
            return (
              <Button
                key={preset.label}
                variant={selected ? 'default' : 'outline'}
                aria-pressed={selected}
                className="h-8 rounded-full px-3"
                onClick={() => onChange(selected ? { minPrice: null, maxPrice: null, page: 1 } : { minPrice: preset.min, maxPrice: preset.max, page: 1 })}
              >
                {preset.label}
              </Button>
            )
          })}
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-min`} className="text-xs text-muted-foreground">Min (Rp)</Label>
            <Input
              id={`${id}-min`}
              inputMode="numeric"
              placeholder="0"
              value={state.minPrice ?? ''}
              onChange={(event) => onChange({ minPrice: parsePrice(event.target.value), page: 1 })}
            />
          </div>
          <span className="pb-2 text-muted-foreground" aria-hidden>–</span>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-max`} className="text-xs text-muted-foreground">Max (Rp)</Label>
            <Input
              id={`${id}-max`}
              inputMode="numeric"
              placeholder="Any"
              value={state.maxPrice ?? ''}
              onChange={(event) => onChange({ maxPrice: parsePrice(event.target.value), page: 1 })}
            />
          </div>
        </div>
      </FilterGroup>
    </div>
  )
}
