import { z } from "zod"

const paymentScreenshotDataUrl = z
  .string()
  .min(1, "Upload a screenshot of your successful payment.")
  .max(3_600_000, "The screenshot must be under 2.5 MB.")
  .regex(
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/,
    "Choose a PNG, JPEG or WebP screenshot.",
  )

export const createPlanPaymentSchema = z
  .object({
    planKey: z.enum(["monthly", "sixMonths", "oneYear", "oneTime"]),
    bankName: z.string().trim().min(2).max(120),
    accountHolderName: z.string().trim().min(2).max(120),
    accountNumber: z.string().trim().max(64).default(""),
    iban: z.string().trim().max(34).default(""),
    transactionReference: z.string().trim().max(120).default(""),
    screenshotDataUrl: paymentScreenshotDataUrl,
  })
  .strict()
  .refine((value) => value.accountNumber.length > 0 || value.iban.length > 0, {
    message: "Enter your account number or IBAN.",
    path: ["accountNumber"],
  })

const dateInput = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date.")

const validDateRange = (value: { from?: string; to?: string }) =>
  !value.from || !value.to || value.from <= value.to

export const listPlanPaymentsQuerySchema = z
  .object({
    status: z.enum(["all", "pending", "approved", "rejected"]).default("pending"),
    from: dateInput.optional(),
    to: dateInput.optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict()
  .refine(validDateRange, {
    message: "The start date must be on or before the end date.",
    path: ["from"],
  })

export const planPaymentSummaryQuerySchema = z
  .object({
    from: dateInput.optional(),
    to: dateInput.optional(),
  })
  .strict()
  .refine(validDateRange, {
    message: "The start date must be on or before the end date.",
    path: ["from"],
  })

export const reviewPlanPaymentSchema = z
  .object({
    decision: z.enum(["approve", "reject"]),
  })
  .strict()

export type CreatePlanPaymentInput = z.infer<typeof createPlanPaymentSchema>
export type ListPlanPaymentsQuery = z.infer<
  typeof listPlanPaymentsQuerySchema
>
export type PlanPaymentSummaryQuery = z.infer<
  typeof planPaymentSummaryQuerySchema
>
export type ReviewPlanPaymentInput = z.infer<typeof reviewPlanPaymentSchema>
