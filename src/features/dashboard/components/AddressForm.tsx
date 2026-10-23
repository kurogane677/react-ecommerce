import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Address, AddressPayload } from '@/features/dashboard/types'

interface Props {
  address?: Address | null
  busy?: boolean
  onSubmit: (payload: AddressPayload) => void
  onCancel: () => void
}

const emptyAddress: AddressPayload = { label: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: '', isDefault: false }

function toFormValues(address: Address): AddressPayload {
  return {
    label: address.label ?? '',
    line1: address.line1,
    line2: address.line2 ?? '',
    city: address.city,
    state: address.state ?? '',
    postalCode: address.postalCode ?? '',
    country: address.country,
    isDefault: address.isDefault,
  }
}

export function AddressForm({ address, busy, onSubmit, onCancel }: Props) {
  const { register, handleSubmit, reset } = useForm<AddressPayload>({ defaultValues: emptyAddress })
  useEffect(() => {
    reset(address ? toFormValues(address) : emptyAddress)
  }, [address, reset])

  return (
    <form className="grid gap-3 rounded-md border p-4" onSubmit={handleSubmit((data) => onSubmit(data))}>
      <label htmlFor="address-label" className="sr-only">Label</label>
      <Input id="address-label" aria-label="Label" placeholder="Label" {...register('label')} />
      <label htmlFor="address-line1" className="sr-only">Address line 1</label>
      <Input id="address-line1" aria-label="Address line 1" placeholder="Address line 1" required {...register('line1')} />
      <label htmlFor="address-line2" className="sr-only">Address line 2</label>
      <Input id="address-line2" aria-label="Address line 2" placeholder="Address line 2" {...register('line2')} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label htmlFor="address-city" className="sr-only">City</label>
        <Input id="address-city" aria-label="City" placeholder="City" required {...register('city')} />
        <label htmlFor="address-state" className="sr-only">State</label>
        <Input id="address-state" aria-label="State" placeholder="State" {...register('state')} />
        <label htmlFor="address-postal-code" className="sr-only">Postal code</label>
        <Input id="address-postal-code" aria-label="Postal code" placeholder="Postal code" {...register('postalCode')} />
        <label htmlFor="address-country" className="sr-only">Country</label>
        <Input id="address-country" aria-label="Country" placeholder="Country" required {...register('country')} />
      </div>
      <label className="flex items-center gap-2 text-sm"><input aria-label="Default address" type="checkbox" {...register('isDefault')} /> Default address</label>
      <div className="flex gap-2"><Button disabled={busy} type="submit">Save</Button><Button type="button" variant="outline" onClick={onCancel}>Cancel</Button></div>
    </form>
  )
}
