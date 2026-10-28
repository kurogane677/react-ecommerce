import { z } from 'zod'

// Limits mirror CreateProductRequest/UpdateProductRequest in the backend
export const productSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(200, 'Name is too long'),
  // Optional: the backend generates one from the name when blank. Stored trimmed and uppercase.
  sku: z
    .string()
    .trim()
    .max(50, 'SKU must be at most 50 characters')
    .regex(/^[A-Za-z0-9_-]*$/, 'Use letters, numbers, dashes and underscores only')
    .transform((value) => value.toUpperCase()),
  // '' = no category (the backend allows null)
  categoryId: z.string(),
  description: z.string().trim().max(2000, 'Description is too long'),
  // Decimal on the backend; seeded prices have cents
  price: z
    .number({ error: 'Price is required' })
    .min(0, 'Price cannot be negative')
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, 'Use at most 2 decimals'),
  stock: z.number({ error: 'Stock is required' }).int('Stock must be a whole number').min(0, 'Stock cannot be negative'),
  isActive: z.boolean(),
})

export type ProductFormData = z.infer<typeof productSchema>

// Limits mirror CreateCategoryRequest/UpdateCategoryRequest
export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name is too long'),
  // '' = top-level category
  parentId: z.string(),
})

export type CategoryFormData = z.infer<typeof categorySchema>
