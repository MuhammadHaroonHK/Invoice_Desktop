import { z } from "zod"

export const planPaymentKeySchema = z.enum([
  "monthly",
  "sixMonths",
  "oneYear",
  "oneTime",
])

export type PlanPaymentKey = z.infer<typeof planPaymentKeySchema>

/** Paid plans from cheapest to most expensive, used for upgrade-only purchases. */
export const planPaymentKeyOrder: Record<PlanPaymentKey, number> = {
  monthly: 1,
  sixMonths: 2,
  oneYear: 3,
  oneTime: 4,
}

const planTypeToPaymentKey: Record<string, PlanPaymentKey> = {
  monthly: "monthly",
  "six-months": "sixMonths",
  "one-year": "oneYear",
  lifetime: "oneTime",
}

/** Maps a shop's stored plan type to the matching checkout plan key. */
export function planPaymentKeyFromPlanType(
  plan: string | null | undefined,
): PlanPaymentKey | null {
  return plan ? (planTypeToPaymentKey[plan] ?? null) : null
}

export const planPaymentFormSchema = z
  .object({
    bankName: z
      .string()
      .trim()
      .min(2, "Enter your bank name.")
      .max(120, "Bank name is too long."),
    accountHolderName: z
      .string()
      .trim()
      .min(2, "Enter the name on your account.")
      .max(120, "Account holder name is too long."),
    accountNumber: z.string().trim().max(64, "Account number is too long."),
    iban: z.string().trim().max(34, "IBAN is too long."),
    transactionReference: z
      .string()
      .trim()
      .max(120, "Transaction reference is too long."),
    screenshotDataUrl: z
      .string()
      .min(1, "Upload a screenshot of your successful payment.")
      .max(3_600_000, "The screenshot must be under 2.5 MB.")
      .regex(
        /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/,
        "Choose a PNG, JPEG or WebP screenshot.",
      ),
  })
  .superRefine((values, context) => {
    if (!values.accountNumber && !values.iban) {
      context.addIssue({
        code: "custom",
        message: "Enter your account number or IBAN.",
        path: ["accountNumber"],
      })
    }
  })

export type PlanPaymentFormValues = z.infer<typeof planPaymentFormSchema>

export const planPaymentSchema = z.object({
  id: z.string(),
  shopId: z.string(),
  shopName: z.string(),
  submitterName: z.string(),
  submitterEmail: z.string(),
  planKey: planPaymentKeySchema,
  planName: z.string(),
  planType: z.enum(["monthly", "six-months", "one-year", "lifetime"]),
  amount: z.number(),
  currency: z.string(),
  bankName: z.string(),
  accountHolderName: z.string(),
  accountNumber: z.string(),
  iban: z.string(),
  transactionReference: z.string(),
  status: z.enum(["pending", "processing", "approved", "rejected"]),
  reviewedAt: z.string().nullable(),
  createdAt: z.string(),
})

export type PlanPayment = z.infer<typeof planPaymentSchema>

export const planPaymentListSchema = z.object({
  items: z.array(planPaymentSchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
  counts: z.object({
    all: z.number(),
    pending: z.number(),
    approved: z.number(),
    rejected: z.number(),
  }),
})

export type PlanPaymentList = z.infer<typeof planPaymentListSchema>
export type PlanPaymentStatusFilter = "all" | "pending" | "approved" | "rejected"

export const planPaymentSummarySchema = z.object({
  currency: z.string(),
  range: z.object({
    from: z.string().nullable(),
    to: z.string().nullable(),
  }),
  totals: z.object({
    earnings: z.number(),
    pendingAmount: z.number(),
    pendingCount: z.number(),
    approvedCount: z.number(),
    rejectedCount: z.number(),
    requestCount: z.number(),
  }),
  todayEarnings: z.number(),
  monthEarnings: z.number(),
  lastMonthEarnings: z.number(),
  allTimeEarnings: z.number(),
  monthly: z.array(
    z.object({
      month: z.string(),
      earnings: z.number(),
      count: z.number(),
    }),
  ),
  plans: z.array(
    z.object({
      planKey: planPaymentKeySchema,
      planName: z.string(),
      amount: z.number(),
      count: z.number(),
    }),
  ),
})

export type PlanPaymentSummary = z.infer<typeof planPaymentSummarySchema>
