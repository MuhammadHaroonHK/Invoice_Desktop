import { z } from "zod"

export const listShopsQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    status: z.enum(["all", "active", "inactive"]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(6),
  })
  .strict()

const shopFields = {
  name: z
    .string()
    .trim()
    .min(2, "Shop name must be at least 2 characters.")
    .max(120, "Shop name is too long."),
  address: z.string().trim().max(200, "Address is too long.").default(""),
  phone: z
    .string()
    .trim()
    .min(3, "Phone number is required.")
    .max(40, "Phone number is too long."),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(40, "Username is too long.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Use letters, numbers, dots, underscores or hyphens only.",
    ),
  email: z.email("Enter a valid email address.").max(254),
  logoUrl: z.string().url("Must be a valid URL.").nullable().optional(),
  logoPublicId: z.string().trim().nullable().optional(),
}

export const createShopSchema = z
  .object({
    ...shopFields,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password is too long."),
  })
  .strict()

export const updateShopSchema = z
  .object({
    name: shopFields.name.optional(),
    address: shopFields.address.optional(),
    phone: shopFields.phone.optional(),
    logoUrl: z.string().url("Must be a valid URL.").nullable().optional(),
    logoPublicId: z.string().trim().nullable().optional(),
    username: shopFields.username.optional(),
    email: shopFields.email.optional(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password is too long.")
      .optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  })

export const setShopStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict()

export const setShopPlanSchema = z
  .object({
    plan: z.enum(['trial', 'monthly', 'six-months', 'one-year', 'lifetime']),
  })
  .strict()

export type ListShopsQuery = z.infer<typeof listShopsQuerySchema>
export type CreateShopInput = z.infer<typeof createShopSchema>
export type UpdateShopInput = z.infer<typeof updateShopSchema>
export type SetShopStatusInput = z.infer<typeof setShopStatusSchema>
export type SetShopPlanInput = z.infer<typeof setShopPlanSchema>
