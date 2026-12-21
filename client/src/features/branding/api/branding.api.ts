import { http } from "@/lib/http"

import {
  platformBrandingSchema,
  shopBrandingSchema,
  type PlatformBranding,
  type ShopBranding,
} from "../model/branding"

export async function fetchPlatformBranding(): Promise<PlatformBranding> {
  const payload = await http.get<{ platform: unknown }>("/platform", {
    skipAuth: true,
  })

  return platformBrandingSchema.parse(payload.platform)
}

export async function fetchShopBranding(): Promise<ShopBranding> {
  const payload = await http.get<{ shop: unknown }>("/shop/branding")

  return shopBrandingSchema.parse(payload.shop)
}
