// Midtrans charges whole rupiah per item: each unit price is rounded before it's multiplied by
// the quantity, and the total must equal the sum of those lines. Product prices carry cents, so
// totals are summed from rounded lines here too, rather than rounding the backend's cents total
// (which can differ by a rupiah or more).
interface Line {
  unitPrice: number
  quantity: number
}

export const chargedUnitPrice = (unitPrice: number) => Math.round(unitPrice)

export const chargedSubtotal = (line: Line) => chargedUnitPrice(line.unitPrice) * line.quantity

export const chargedTotal = (lines: Line[]) => lines.reduce((sum, line) => sum + chargedSubtotal(line), 0)
