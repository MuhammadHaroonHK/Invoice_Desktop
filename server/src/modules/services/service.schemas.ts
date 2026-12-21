import { z } from "zod"

import { SERVICE_CATEGORIES, SERVICE_TYPES } from "./service.model.js"

export const serviceGroupSchema = z
  .enum(["all", "services", "toner", "items"])
  .default("all")

export const serviceStatusSchema = z
  .enum(["all", "active", "inactive"])
  .default("all")

export const listServicesQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    group: serviceGroupSchema,
    status: serviceStatusSchema,
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
  })
  .strict()

const serviceFields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  description: z.string().trim().max(300).default(""),
  category: z.enum(SERVICE_CATEGORIES),
  type: z.enum(SERVICE_TYPES),
  unitPrice: z.coerce
    .number()
    .int("Unit price must be a whole number.")
    .min(0, "Unit price cannot be negative.")
    .max(10_000_000, "Unit price is too large."),
  isActive: z.boolean().default(true),
}

export const createServiceSchema = z.object(serviceFields).strict()

export const updateServiceSchema = z
  .object({
    name: serviceFields.name.optional(),
    description: serviceFields.description.optional(),
    category: serviceFields.category.optional(),
    type: serviceFields.type.optional(),
    unitPrice: serviceFields.unitPrice.optional(),
    isActive: serviceFields.isActive.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  })

export type ListServicesQuery = z.infer<typeof listServicesQuerySchema>
export type CreateServiceInput = z.infer<typeof createServiceSchema>
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>
