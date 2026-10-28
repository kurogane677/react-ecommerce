import { useState } from 'react'
import { formatNumber, formatPrice } from '@/features/catalog/format'
import type { DayRevenue } from '@/features/reports/report'
import { cn } from 'cn'

const compactPrice = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', notation: 'compact', maximumFractionDigits: 1 })
const shortDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

const TICKS = 4

// Smallest 1/2/2.5/5 × 10^n step that fits the largest value in TICKS steps
function niceStep(max: number) {
  if (max <= 0) return 1
  const raw = max / TICKS
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  return ([1, 2, 2.5, 5, 10].find((factor) => factor * magnitude >= raw) ?? 10) * magnitude
}

// Single series, so no legend: the card title says what's plotted. Hovering a day shows its
// figures; the table below carries every value for keyboard and screen reader users.
export function RevenueChart({ days }: { days: DayRevenue[] }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const step = niceStep(Math.max(...days.map((day) => day.revenue)))
  const top = step * TICKS
  const ticks = Array.from({ length: TICKS + 1 }, (_, index) => index * step)
  const labelled = new Set([0, Math.floor((days.length - 1) / 2), days.length - 1])
  const active = hovered === null ? null : days[hovered]

  return (
    <figure className="grid gap-3">
      <div className="relative h-56 pl-16" onPointerLeave={() => setHovered(null)}>
        {ticks.map((tick) => (
          <div key={tick} className="pointer-events-none absolute inset-x-0 flex items-center" style={{ bottom: `${(tick / top) * 100}%` }}>
            <span className="w-16 translate-y-1/2 pr-2 text-right text-xs text-muted-foreground tabular-nums">{compactPrice.format(tick)}</span>
            <span className="h-px flex-1 bg-border" />
          </div>
        ))}
        <div className="absolute inset-y-0 right-0 left-16 flex items-end gap-[2px]" aria-hidden>
          {days.map((day, index) => (
            <div
              key={day.day}
              className={cn('flex h-full flex-1 items-end justify-center rounded-t-sm', hovered === index && 'bg-muted/70')}
              onPointerEnter={() => setHovered(index)}
            >
              {day.revenue > 0 && (
                <div className="w-full max-w-6 rounded-t-[4px] bg-primary" style={{ height: `${(day.revenue / top) * 100}%` }} />
              )}
            </div>
          ))}
          {active && hovered !== null && (
            <div
              className={cn(
                'pointer-events-none absolute -top-2 z-10 grid min-w-36 -translate-y-full gap-0.5 rounded-lg bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md ring-1 ring-border',
                hovered < days.length / 4 ? 'translate-x-0' : hovered > (days.length * 3) / 4 ? '-translate-x-full' : '-translate-x-1/2',
              )}
              style={{ left: `${((hovered + 0.5) / days.length) * 100}%` }}
            >
              <span className="text-muted-foreground">{longDay.format(active.date)}</span>
              <span className="text-sm font-semibold tabular-nums">{formatPrice(active.revenue)}</span>
              <span className="text-muted-foreground">{active.orders === 1 ? '1 paid order' : `${formatNumber(active.orders)} paid orders`}</span>
            </div>
          )}
        </div>
      </div>
      <div className="relative h-4 pl-16 text-xs text-muted-foreground" aria-hidden>
        <div className="relative h-full">
          {[...labelled].map((index) => (
            <span
              key={index}
              className={cn('absolute top-0 whitespace-nowrap', index === 0 ? '' : index === days.length - 1 ? '-translate-x-full' : '-translate-x-1/2')}
              style={{ left: index === 0 ? 0 : `${((index + (index === days.length - 1 ? 1 : 0.5)) / days.length) * 100}%` }}
            >
              {shortDay.format(days[index].date)}
            </span>
          ))}
        </div>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Show as table</summary>
        <div className="mt-2 max-h-72 overflow-y-auto rounded-lg ring-1 ring-border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-left text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Day</th>
                <th className="px-3 py-2 text-right font-medium">Paid orders</th>
                <th className="px-3 py-2 text-right font-medium">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day.day} className="border-t">
                  <td className="px-3 py-1.5">{longDay.format(day.date)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatNumber(day.orders)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatPrice(day.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
