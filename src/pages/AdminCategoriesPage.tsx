import { useState } from 'react'
import { CornerDownRightIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CategoryFormDialog } from '@/features/catalog/components/CategoryFormDialog'
import { formatNumber } from '@/features/catalog/format'
import { useCategories } from '@/features/catalog/hooks'
import { catalogService } from '@/features/catalog/service'
import { categoryLabel, categoryTree, type Category, type CategoryPayload } from '@/features/catalog/types'
import { errorMessage } from '@/lib/errorMessage'

// What stops a delete: the backend soft-deletes without checking, which would leave subcategories
// pointing at a missing parent and products whose category can't be saved again
type DeleteCheck = { state: 'checking' } | { state: 'blocked'; reason: string } | { state: 'ok' }

export default function AdminCategoriesPage() {
  const { categories, error: loadError, retry: reload } = useCategories()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // undefined = dialog closed, null = adding a new category
  const [editing, setEditing] = useState<Category | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const [deleteCheck, setDeleteCheck] = useState<DeleteCheck>({ state: 'checking' })

  const rows = categories ? categoryTree(categories) : []

  function openEditor(category: Category | null) {
    setError(null)
    setEditing(category)
  }

  async function save(payload: CategoryPayload) {
    setBusy(true)
    setError(null)
    try {
      if (editing) await catalogService.updateCategory(editing.id, payload)
      else await catalogService.createCategory(payload)
      setEditing(undefined)
      reload()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function startDelete(category: Category, childCount: number) {
    setError(null)
    setDeleting(category)
    if (childCount > 0) {
      setDeleteCheck({ state: 'blocked', reason: `It has ${childCount === 1 ? 'a subcategory' : `${childCount} subcategories`}. Move or delete ${childCount === 1 ? 'it' : 'them'} first.` })
      return
    }
    setDeleteCheck({ state: 'checking' })
    try {
      const products = await catalogService.countProducts(category.id)
      setDeleteCheck(
        products > 0
          ? { state: 'blocked', reason: `${formatNumber(products)} active ${products === 1 ? 'product uses' : 'products use'} it. Move ${products === 1 ? 'it' : 'them'} to another category first.` }
          : { state: 'ok' },
      )
    } catch (err) {
      setDeleteCheck({ state: 'blocked', reason: `We couldn't check its products (${errorMessage(err).replace(/\.$/, '')}). Try again.` })
    }
  }

  async function confirmDelete() {
    const target = deleting
    if (!target) return
    setBusy(true)
    try {
      await catalogService.deleteCategory(target.id)
      reload()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
      // Closes even on failure so the dialog doesn't cover the error banner
      setDeleting(null)
    }
  }

  return (
    <main className="mx-auto grid w-full max-w-4xl content-start gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-xl font-semibold tracking-tight">Categories</h1>
          <p className="text-sm text-muted-foreground">Organize the catalog. Categories can nest under a parent.</p>
        </div>
        <Button className="h-9 px-3" onClick={() => openEditor(null)} disabled={categories === null}>
          <PlusIcon data-icon="inline-start" /> Add category
        </Button>
      </header>

      {(loadError || (error && editing === undefined)) && (
        <Card className="ring-destructive/40">
          <CardContent className="flex items-center justify-between gap-3 text-destructive">
            <p>{loadError ?? error}</p>
            {loadError && <Button variant="outline" size="sm" onClick={reload}>Retry</Button>}
          </CardContent>
        </Card>
      )}

      {!categories ? (
        !loadError && <Skeleton className="h-96 rounded-xl bg-card" />
      ) : (
        <Card className="gap-0 py-0">
          {rows.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No categories yet. Add the first one.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="text-right">Subcategories</TableHead>
                  <TableHead className="w-24"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ category, depth, childCount }) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <div className="flex items-center gap-1.5" style={{ paddingLeft: `${Math.max(0, depth - 1) * 1.5 + (depth ? 0.25 : 0)}rem` }}>
                        {depth > 0 && <CornerDownRightIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
                        <span className={depth === 0 ? 'font-medium' : undefined}>{category.name}</span>
                        {depth > 0 && <span className="sr-only">(in {categoryLabel(categories, category.parentId)})</span>}
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">{childCount || '—'}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" aria-label={`Edit ${category.name}`} disabled={busy} onClick={() => openEditor(category)}>
                          <PencilIcon />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          aria-label={`Delete ${category.name}`}
                          disabled={busy}
                          onClick={() => void startDelete(category, childCount)}
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      <CategoryFormDialog
        category={editing}
        categories={categories ?? []}
        busy={busy}
        error={editing !== undefined ? error : null}
        onSubmit={(payload) => void save(payload)}
        onClose={() => {
          setEditing(undefined)
          setError(null)
        }}
      />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{deleteCheck.state === 'blocked' ? `Can't delete ${deleting?.name}` : `Delete ${deleting?.name}?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteCheck.state === 'checking' && 'Checking whether any products use this category…'}
              {deleteCheck.state === 'blocked' && deleteCheck.reason}
              {deleteCheck.state === 'ok' &&
                "No active products use it. It will disappear from the catalog filters, and its name can't be used again for a new category."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{deleteCheck.state === 'blocked' ? 'Close' : 'Cancel'}</AlertDialogCancel>
            {deleteCheck.state !== 'blocked' && (
              <AlertDialogAction variant="destructive" disabled={busy || deleteCheck.state === 'checking'} onClick={() => void confirmDelete()}>
                {busy ? 'Deleting…' : 'Delete'}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
