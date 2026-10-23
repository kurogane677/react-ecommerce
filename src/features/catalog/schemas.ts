import { z } from 'zod'
import { PRODUCT_STATUSES } from './types'

const wholeNumber = (label: string) =>
  z.number({ error: `${label} is required` }).int(`${label} must be a whole number`).min(0, `${label} cannot be negative`)

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120, 'Name is too long'),
  sku: z
    .string()
    .trim()
    .min(3, 'SKU must be at least 3 characters')
    .max(32, 'SKU is too long')
    .regex(/^[A-Za-z0-9-]+$/, 'Use letters, numbers and dashes only')
    .transform((value) => value.toUpperCase()),
  brand: z.string().trim().min(2, 'Brand must be at least 2 characters').max(60, 'Brand is too long'),
  category: z.string().min(1, 'Category is required'),
  description: z.string().trim().max(500, 'Description is too long'),
  featured: z.boolean(),
  price: wholeNumber('Price'),
  stock: wholeNumber('Stock'),
  lowStockThreshold: wholeNumber('Low stock threshold'),
  status: z.enum(PRODUCT_STATUSES),
})

export type ProductFormData = z.infer<typeof productSchema>
