import { z } from "zod"

import { isCloudinaryUrl } from "../../lib/cloudinary.js"

const logoUrl = z
  .string()
  .trim()
  .max(2048, "Logo URL is too long.")
  .nullable()
  .optional()
  .refine(
    (value) => !value || isCloudinaryUrl(value),
    "Upload the logo through the app so it is stored securely.",
  )

const supportEmail = z
  .string()
  .trim()
  .max(254, "Support email is too long.")
  .optional()
  .refine(
    (value) => !value || z.email().safeParse(value).success,
    "Enter a valid support email address.",
  )

const whatsappNumber = z
  .string()
  .trim()
  .max(11, "WhatsApp number is too long.")
  .optional()
  .refine(
    (value) => !value || /^[0-9+\s()-]{6,40}$/.test(value),
    "Use digits, spaces, +, - or parentheses for the WhatsApp number.",
  )

const planPricing = z
  .object({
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
  .strict()

const platformPricing = z
  .object({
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
    monthly: planPricing,
    sixMonths: planPricing,
    oneYear: planPricing,
    oneTime: planPricing,
  })
  .strict()

const platformPaymentAccount = z
  .object({
    bankName: z.string().trim().max(120, "Bank name is too long.").optional(),
    accountHolderName: z
      .string()
      .trim()
      .max(120, "Account holder name is too long.")
      .optional(),
    accountNumber: z
      .string()
      .trim()
      .max(64, "Account number is too long.")
      .optional(),
    iban: z
      .string()
      .trim()
      .max(34, "IBAN is too long.")
      .optional(),
    branchName: z
      .string()
      .trim()
      .max(120, "Branch name is too long.")
      .optional(),
    branchCode: z
      .string()
      .trim()
      .max(32, "Branch code is too long.")
      .optional(),
  })
  .strict()

export const updatePlatformSettingsSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Platform name must be at least 2 characters.")
      .max(120, "Platform name is too long.")
      .optional(),
    supportEmail,
    supportPhone: z
      .string()
      .trim()
      .max(11, "Support phone is too long.")
      .optional(),
    whatsappNumber,
    address: z
      .string()
      .trim()
      .max(200, "Address is too long.")
      .optional(),
    pricing: platformPricing.optional(),
    paymentAccount: platformPaymentAccount.optional(),
    logoUrl,
    logoPublicId: z
      .string()
      .trim()
      .max(255, "Logo public id is too long.")
      .nullable()
      .optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  })

export type UpdatePlatformSettingsInput = z.infer<
  typeof updatePlatformSettingsSchema
>
