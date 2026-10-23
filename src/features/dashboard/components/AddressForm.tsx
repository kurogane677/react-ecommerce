import { useForm } from 'react-hook-form'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { addressSchema } from '@/features/dashboard/schemas'
import type { Address, AddressPayload } from '@/features/dashboard/types'
import { zodResolver } from '@/lib/zodResolver'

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

// Values come from defaultValues only: calling reset() after mount desyncs the Base UI inputs from
// the form state, which made Save send empty fields. AddressList remounts this form per address.
export function AddressForm({ address, busy, onSubmit, onCancel }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AddressPayload>({
    resolver: zodResolver(addressSchema),
    defaultValues: address ? toFormValues(address) : emptyAddress,
  })

  return (
    <form className="grid gap-4 rounded-lg border p-4" noValidate onSubmit={handleSubmit((data) => onSubmit(data))}>
      <p className="font-medium">{address ? 'Edit address' : 'New address'}</p>
      <FormField id="address-label" label="Label" placeholder="Home, Office…" error={errors.label?.message} {...register('label')} />
      <FormField id="address-line1" label="Address line 1" autoComplete="address-line1" error={errors.line1?.message} {...register('line1')} />
      <FormField id="address-line2" label="Address line 2 (optional)" autoComplete="address-line2" error={errors.line2?.message} {...register('line2')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="address-city" label="City" autoComplete="address-level2" error={errors.city?.message} {...register('city')} />
        <FormField id="address-state" label="State / Province" autoComplete="address-level1" error={errors.state?.message} {...register('state')} />
        <FormField id="address-postal-code" label="Postal code" autoComplete="postal-code" error={errors.postalCode?.message} {...register('postalCode')} />
        <FormField id="address-country" label="Country" autoComplete="country-name" error={errors.country?.message} {...register('country')} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-primary" {...register('isDefault')} /> Use as default address
      </label>
      <div className="flex gap-2">
        <Button disabled={busy} type="submit">{busy ? 'Saving…' : 'Save address'}</Button>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}
