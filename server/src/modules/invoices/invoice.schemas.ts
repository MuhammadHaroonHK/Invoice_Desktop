import { z } from "zod"

import { PAYMENT_METHODS } from "../payments/payment.model.js"
import { SERVICE_CATEGORIES, SERVICE_TYPES } from "../services/service.model.js"

import { DISCOUNT_MODES } from "./invoice.model.js"

const dateInput = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date.")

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
  .refine(
    (value) => !value.from || !value.to || value.from <= value.to,
    { message: "The start date must be on or before the end date.", path: ["from"] },
  )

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
    customerName: z
      .string()
      .trim()
      .min(2, "Customer name is required.")
      .max(120),
    phoneNumber: z
      .string()
      .trim()
      .min(3, "Phone number is required.")
      .max(40),
    address: z.string().trim().max(200).default(""),
    jobReference: z.string().trim().max(160).default(""),
    issuedAt: z
      .string()
      .datetime({ offset: true, message: "Use an ISO date-time." })
      .optional(),
    lines: z.array(invoiceLineSchema).min(1, "Add at least one line.").max(100),
    discountMode: z.enum(DISCOUNT_MODES).default("amount"),
    discountValue: z.coerce
      .number()
      .int("Discount must be a whole number.")
      .min(0)
      .max(10_000_000)
      .default(0),
    paymentAmount: z.coerce
      .number()
      .int("Payment must be a whole number.")
      .min(0)
      .max(10_000_000)
      .default(0),
    paymentMethod: z.enum(PAYMENT_METHODS).default("cash"),
    notes: z.string().trim().max(500).default(""),
  })
  .strict()

export type ListInvoicesQuery = z.infer<typeof listInvoicesQuerySchema>
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>
