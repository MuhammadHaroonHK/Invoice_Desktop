import { z } from "zod"

import { platformPaymentAccountSchema } from "@/lib/platform-payment-account"
import { platformPricingSchema } from "@/lib/platform-pricing"

export { platformPaymentAccountSchema }
export type { PlatformPaymentAccount } from "@/lib/platform-payment-account"

export const platformSettingsSchema = z.object({
  name: z.string(),
  logoUrl: z.string().nullable(),
  supportEmail: z.string(),
  supportPhone: z.string(),
  whatsappNumber: z.string(),
  address: z.string(),
  pricing: platformPricingSchema,
  paymentAccount: platformPaymentAccountSchema,
  updatedAt: z.string(),
})

export type PlatformSettings = z.infer<typeof platformSettingsSchema>

const supportEmail = z
  .string()
  .trim()
  .max(254, "Keep the support email under 254 characters.")
  .refine(
    (value) => !value || z.email().safeParse(value).success,
    "Enter a valid support email address.",
  )

const whatsappNumber = z
  .string()
  .trim()
  .max(11, "Keep the WhatsApp number under 11 characters.")
  .refine(
    (value) => !value || /^[0-9+\s()-]{6,40}$/.test(value),
    "Use digits, spaces, +, - or parentheses for the WhatsApp number.",
  )

const planPricingFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a plan name.")
    .max(40, "Keep the plan name under 40 characters."),
  price: z
    .number()
    .min(0, "Price cannot be negative.")
    .max(10_000_000, "Price is too large."),
  period: z
    .string()
    .trim()
    .min(1, "Enter a billing period.")
    .max(40, "Keep the billing period under 40 characters."),
  description: z
    .string()
    .trim()
    .max(200, "Keep the plan description under 200 characters."),
})

export const platformPricingFormSchema = z.object({
  currency: z
    .string()
    .trim()
    .min(1, "Enter a currency symbol.")
    .max(8, "Keep the currency symbol under 8 characters."),
  trialDays: z
    .number()
    .int("Trial days must be a whole number.")
    .min(0, "Trial days cannot be negative.")
    .max(365, "Trial days cannot exceed 365."),
  monthly: planPricingFormSchema,
  sixMonths: planPricingFormSchema,
  oneYear: planPricingFormSchema,
  oneTime: planPricingFormSchema,
})

export type PlatformPricingFormValues = z.infer<
  typeof platformPricingFormSchema
>

export const platformPaymentAccountFormSchema = z.object({
  bankName: z
    .string()
    .trim()
    .max(120, "Keep the bank name under 120 characters."),
  accountHolderName: z
    .string()
    .trim()
    .max(120, "Keep the account holder name under 120 characters."),
  accountNumber: z
    .string()
    .trim()
    .max(64, "Keep the account number under 64 characters."),
  iban: z.string().trim().max(34, "Keep the IBAN under 34 characters."),
  branchName: z
    .string()
    .trim()
    .max(120, "Keep the branch name under 120 characters."),
  branchCode: z
    .string()
    .trim()
    .max(32, "Keep the branch code under 32 characters."),
})

export type PlatformPaymentAccountFormValues = z.infer<
  typeof platformPaymentAccountFormSchema
>

export const platformSettingsFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter a platform name with at least 2 characters.")
    .max(120, "Keep the platform name under 120 characters."),
  supportEmail,
  supportPhone: z
    .string()
    .trim()
    .max(11, "Keep the support phone under 11 characters."),
  whatsappNumber,
  address: z
    .string()
    .trim()
    .max(200, "Keep the address under 200 characters."),
  pricing: platformPricingFormSchema,
})

export type PlatformSettingsFormValues = z.infer<
  typeof platformSettingsFormSchema
>
