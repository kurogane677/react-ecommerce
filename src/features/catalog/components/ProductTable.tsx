import { ArchiveIcon, CheckCircle2Icon, MoreHorizontalIcon, PencilIcon, PackageSearchIcon, Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { StatusBadge, StockBadge } from '@/features/catalog/components/ProductBadges'
import { formatDate, formatNumber, formatPrice } from '@/features/catalog/format'
import { stockLevel, type Product, type ProductStatus } from '@/features/catalog/types'
import { cn } from 'cn' 

interface Props {
  products: Product[]
  busy: boolean
  onEdit: (product: Product) => void
  onSetStatus: (product: Product, status: ProductStatus) => void
  onDelete: (product: Product) => void
}

const stockText = { 'in-stock': 'text-foreground', 'low-stock': 'text-warning', 'out-of-stock': 'text-destructive' } as const

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

export function ProductTable({ products, busy, onEdit, onSetStatus, onDelete }: Props) {
  if (products.length === 0) {
    return (
      <div className="grid place-items-center gap-2 px-6 py-16 text-center">
        <PackageSearchIcon className="size-8 text-muted-foreground" />
        <p className="font-medium">No products found</p>
        <p className="text-sm text-muted-foreground">Try a different search term or clear the filters.</p>
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/60 hover:bg-muted/60">
          <TableHead className="pl-4">Product</TableHead>
          <TableHead>Category</TableHead>
          <TableHead className="text-right">Price</TableHead>
          <TableHead className="text-right">Stock</TableHead>
          <TableHead>Inventory</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Updated</TableHead>
          <TableHead className="w-12 pr-4"><span className="sr-only">Actions</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.id}>
            <TableCell className="pl-4">
              <div className="flex min-w-56 items-center gap-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-md border bg-muted text-xs font-medium text-muted-foreground">
                  {initials(product.name)}
                </div>
                <div className="grid min-w-0">
                  <button
                    type="button"
                    className="truncate text-left font-medium hover:underline"
                    onClick={() => onEdit(product)}
                  >
                    {product.name}
                  </button>
                  <span className="font-mono text-xs text-muted-foreground">{product.sku}</span>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <div className="grid">
                <span>{product.category}</span>
                <span className="text-xs text-muted-foreground">{product.brand}</span>
              </div>
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatPrice(product.price)}</TableCell>
            <TableCell className={cn('text-right font-medium tabular-nums', stockText[stockLevel(product)])}>
              {formatNumber(product.stock)}
            </TableCell>
            <TableCell><StockBadge product={product} /></TableCell>
            <TableCell><StatusBadge status={product.status} /></TableCell>
            <TableCell className="text-muted-foreground">{formatDate(product.updatedAt)}</TableCell>
            <TableCell className="pr-4">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button variant="ghost" size="icon-sm" disabled={busy} aria-label={`Actions for ${product.name}`} />}
                >
                  <MoreHorizontalIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem onClick={() => onEdit(product)}>
                    <PencilIcon /> Edit
                  </DropdownMenuItem>
                  {product.status !== 'active' && (
                    <DropdownMenuItem onClick={() => onSetStatus(product, 'active')}>
                      <CheckCircle2Icon /> Publish
                    </DropdownMenuItem>
                  )}
                  {product.status !== 'archived' && (
                    <DropdownMenuItem onClick={() => onSetStatus(product, 'archived')}>
                      <ArchiveIcon /> Archive
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => onDelete(product)}>
                    <Trash2Icon /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
