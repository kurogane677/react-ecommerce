import { useState } from 'react'
import { MapPinIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AddressForm } from '@/features/dashboard/components/AddressForm'
import type { Address, AddressPayload } from '@/features/dashboard/types'

interface Props {
  addresses: Address[]
  busy?: boolean
  onCreate: (payload: AddressPayload) => Promise<boolean>
  onUpdate: (id: string, payload: AddressPayload) => Promise<boolean>
  onDelete: (id: string) => Promise<boolean>
}

// null = form closed, 'new' = adding, Address = editing that address
type FormState = null | 'new' | Address

function formatAddress(address: Address) {
  return [address.line1, address.line2, address.city, address.state, address.postalCode, address.country]
    .filter(Boolean)
    .join(', ')
}

export function AddressList({ addresses, busy, onCreate, onUpdate, onDelete }: Props) {
  const [form, setForm] = useState<FormState>(null)
  const [deleting, setDeleting] = useState<Address | null>(null)

  // Closes on failure too, so the page's error banner isn't hidden behind the dialog
  async function confirmDelete() {
    if (!deleting) return
    await onDelete(deleting.id)
    setDeleting(null)
  }

  async function submit(payload: AddressPayload) {
    if (form === null) return
    const saved = form === 'new' ? await onCreate(payload) : await onUpdate(form.id, payload)
    if (saved) setForm(null)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Addresses</CardTitle>
        <CardDescription>Shipping addresses saved to your account.</CardDescription>
        {form === null && (
          <CardAction>
            <Button size="sm" onClick={() => setForm('new')}>
              <PlusIcon data-icon="inline-start" /> Add address
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="grid gap-3">
        {form !== null && (
          <AddressForm
            key={form === 'new' ? 'new' : form.id}
            address={form === 'new' ? null : form}
            busy={busy}
            onSubmit={submit}
            onCancel={() => setForm(null)}
          />
        )}
        {addresses.length === 0 && form === null && (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            <MapPinIcon className="size-6" />
            <p>No addresses yet.</p>
          </div>
        )}
        {addresses.map((address) => (
          <div key={address.id} className="flex items-start justify-between gap-3 rounded-lg border p-3">
            <div className="grid gap-1">
              <div className="flex items-center gap-2 font-medium">
                {address.label || 'Address'}
                {address.isDefault && <Badge variant="secondary">Default</Badge>}
              </div>
              <p className="text-muted-foreground">{formatAddress(address)}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button variant="ghost" size="icon-sm" aria-label="Edit address" onClick={() => setForm(address)}>
                <PencilIcon />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label="Delete address" onClick={() => setDeleting(address)}>
                <Trash2Icon />
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this address?</AlertDialogTitle>
            <AlertDialogDescription>{deleting && formatAddress(deleting)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={busy} onClick={() => void confirmDelete()}>
              {busy ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
