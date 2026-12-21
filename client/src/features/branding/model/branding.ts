import { z } from "zod"

import {
  cloneDefaultPlatformPricing,
  platformPricingSchema,
  type PlatformPricing,
} from "@/lib/platform-pricing"

export const platformBrandingSchema = z.object({
  name: z.string(),
  logoUrl: z.string().nullable(),
  supportEmail: z.string(),
  supportPhone: z.string(),
  whatsappNumber: z.string(),
  address: z.string(),
  pricing: platformPricingSchema,
  updatedAt: z.string(),
})

export type PlatformBranding = z.infer<typeof platformBrandingSchema>

export const shopBrandingSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  phone: z.string(),
  logoUrl: z.string().nullable(),
  isActive: z.boolean(),
})

export type ShopBranding = z.infer<typeof shopBrandingSchema>

export interface Branding {
  /** Product or shop name shown in the logo lockup and document titles. */
  name: string
  logoUrl: string | null
  /** Small line under the name in the sidebar/login lockup. */
  subtitle: string
  kind: "platform" | "shop"
  supportEmail?: string
  supportPhone?: string
  whatsappNumber?: string
  address?: string
  pricing?: PlatformPricing
}

export const fallbackPlatformBranding: PlatformBranding = {
  name: "PrintFix",
  logoUrl: null,
  supportEmail: "",
  supportPhone: "",
  whatsappNumber: "",
  address: "",
  pricing: cloneDefaultPlatformPricing(),
  updatedAt: new Date(0).toISOString(),
}
