import { z } from "zod"

/** One plan card shown on the public landing page and edited in platform settings. */
export const platformPlanPricingSchema = z.object({
  name: z.string(),
  price: z.number(),
  period: z.string(),
  description: z.string(),
})

export type PlatformPlanPricing = z.infer<typeof platformPlanPricingSchema>

/** Platform-configured trial and plan pricing for the landing page and checkout. */
export const platformPricingSchema = z.object({
  currency: z.string(),
  trialDays: z.number(),
  monthly: platformPlanPricingSchema,
  sixMonths: platformPlanPricingSchema,
  oneYear: platformPlanPricingSchema,
  oneTime: platformPlanPricingSchema,
})

export type PlatformPricing = z.infer<typeof platformPricingSchema>

export const defaultPlatformPricing: PlatformPricing = {
  currency: "Rs",
  trialDays: 7,
  monthly: {
    name: "Monthly",
    price: 2500,
    period: "per month",
    description: "Flexible billing for a single repair shop.",
  },
  sixMonths: {
    name: "6 Months",
    price: 12000,
    period: "every 6 months",
    description: "Save more with a six-month plan.",
  },
  oneYear: {
    name: "1 Year",
    price: 20000,
    period: "per year",
    description: "Save more with a full-year plan.",
  },
  oneTime: {
    name: "One-time",
    price: 45000,
    period: "one-time",
    description: "Pay once and use PrintFix for life.",
  },
}

/** Returns a fresh copy so forms cannot mutate the shared fallback object. */
export function cloneDefaultPlatformPricing(): PlatformPricing {
  return {
    ...defaultPlatformPricing,
    monthly: { ...defaultPlatformPricing.monthly },
    sixMonths: { ...defaultPlatformPricing.sixMonths },
    oneYear: { ...defaultPlatformPricing.oneYear },
    oneTime: { ...defaultPlatformPricing.oneTime },
  }
}

/** Formats a plan price for display, e.g. `Rs 12,000`. */
export function formatPlanPrice(currency: string, price: number) {
  return `${currency} ${price.toLocaleString("en-PK", {
    maximumFractionDigits: 0,
  })}`
}
