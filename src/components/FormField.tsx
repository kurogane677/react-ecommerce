import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface Props extends ComponentProps<typeof Input> {
  id: string
  label: string
  error?: string
}

// Label + input + validation message, wired for screen readers via aria-describedby
export function FormField({ id, label, error, ...props }: Props) {
  const errorId = `${id}-error`
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} {...props} />
      {error && <p id={errorId} className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
