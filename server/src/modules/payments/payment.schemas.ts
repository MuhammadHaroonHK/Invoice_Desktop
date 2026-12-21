import { z } from "zod"

import { PAYMENT_METHODS } from "./payment.model.js"

export const createPaymentSchema = z
  .object({
    /** Invoice id or invoice number (INV-2026-0148). */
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

export const listPaymentsQuerySchema = z
  .object({
    invoiceId: z.string().trim().max(64).optional(),
  })
  .strict()

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>
export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>
