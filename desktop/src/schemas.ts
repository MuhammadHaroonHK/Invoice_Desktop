import { z } from "zod"

import {
  PAYMENT_METHODS,
  SERVICE_CATEGORIES,
  SERVICE_TYPES,
} from "./types"

const dateInput = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date.")

export const shopSetupSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Shop name must be at least 2 characters.")
      .max(120, "Shop name is too long."),
    phone: z
      .string()
      .trim()
      .min(3, "Phone number is required.")
      .max(40, "Phone number is too long."),
    address: z
      .string()
      .trim()
      .max(200, "Address is too long.")
      .default(""),
    logoUrl: z.string().trim().max(4_000_000).nullable().optional(),
  })
  .strict()

export const updateShopSchema = shopSetupSchema
  .partial()
  .extend({
    logoPublicId: z.string().trim().max(255).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  })

export const uploadImageSchema = z
  .object({
    dataUrl: z
      .string()
      .regex(
        /^data:image\/(png|jpeg|webp);base64,/,
        "Upload a PNG, JPEG or WebP image.",
      )
      .max(5_000_000, "Image is too large."),
  })
  .strict()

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

export const listInvoicesQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    status: z
      .enum(["all", "paid", "partially-paid", "unpaid", "cancelled"])
      .default("all"),
    from: dateInput.optional(),
    to: dateInput.optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
  })
  .strict()
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: "The start date must be on or before the end date.",
    path: ["from"],
  })

const invoiceLineSchema = z
  .object({
    serviceId: z.string().trim().optional(),
    name: z.string().trim().min(1, "Line description is required.").max(160),
    description: z.string().trim().max(300).default(""),
    category: z.enum(SERVICE_CATEGORIES).optional(),
    type: z.enum(SERVICE_TYPES).optional(),
    qty: z.coerce
      .number()
      .int("Quantity must be a whole number.")
      .min(1, "Quantity must be at least 1.")
      .max(999, "Quantity is too large."),
    unitPrice: z.coerce
      .number()
      .int("Unit price must be a whole number.")
      .min(0, "Unit price cannot be negative.")
      .max(10_000_000, "Unit price is too large."),
  })
  .strict()

export const createInvoiceSchema = z
  .object({
    customerName: z.string().trim().min(2, "Customer name is required.").max(120),
    phoneNumber: z.string().trim().min(3, "Phone number is required.").max(40),
    address: z.string().trim().max(200).default(""),
    jobReference: z.string().trim().max(160).default(""),
    issuedAt: z
      .string()
      .datetime({ offset: true, message: "Use an ISO date-time." })
      .optional(),
    lines: z.array(invoiceLineSchema).min(1, "Add at least one line.").max(100),
    discountMode: z.enum(["amount", "percent"]).default("amount"),
    discountValue: z.coerce.number().int().min(0).max(10_000_000).default(0),
    paymentAmount: z.coerce.number().int().min(0).max(10_000_000).default(0),
    paymentMethod: z.enum(PAYMENT_METHODS).default("cash"),
    notes: z.string().trim().max(500).default(""),
  })
  .strict()

export const createPaymentSchema = z
  .object({
    invoiceId: z.string().trim().min(1, "Invoice is required.").max(64),
    amount: z.coerce
      .number()
      .int("Payment amount must be a whole number.")
      .min(1, "Payment amount must be greater than zero.")
      .max(10_000_000, "Payment amount is too large."),
    method: z.enum(PAYMENT_METHODS),
    paidAt: z
      .string()
      .datetime({ offset: true, message: "Use an ISO date-time." })
      .optional(),
    note: z.string().trim().max(300).default(""),
  })
  .strict()

export const dashboardQuerySchema = z
  .object({
    date: dateInput.optional(),
    q: z.string().trim().max(120).optional(),
  })
  .strict()

export const reportSummaryQuerySchema = z
  .object({
    from: dateInput.optional(),
    to: dateInput.optional(),
  })
  .strict()
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: "The start date must be on or before the end date.",
    path: ["from"],
  })

export type ShopSetupInput = z.infer<typeof shopSetupSchema>
export type UpdateShopInput = z.infer<typeof updateShopSchema>
export type ListServicesQuery = z.infer<typeof listServicesQuerySchema>
export type CreateServiceInput = z.infer<typeof createServiceSchema>
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>
export type ListInvoicesQuery = z.infer<typeof listInvoicesQuerySchema>
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>
export type DashboardQuery = z.infer<typeof dashboardQuerySchema>
export type ReportSummaryQuery = z.infer<typeof reportSummaryQuerySchema>
