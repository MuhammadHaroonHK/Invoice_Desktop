import { useQuery } from "@tanstack/react-query"
import type { ReactNode } from "react"

import { isPlatformAdmin, useAuth } from "@/features/auth"

import { fetchPlatformBranding, fetchShopBranding } from "../api/branding.api"
import {
  fallbackPlatformBranding,
  type Branding,
} from "../model/branding"

import { BrandingContext, type BrandingContextValue } from "./branding-context"

const brandingKeys = {
  all: ["branding"] as const,
  platform: ["branding", "platform"] as const,
  shop: (shopId: string | null) => ["branding", "shop", shopId] as const,
}

interface BrandingProviderProps {
  children: ReactNode
}

/**
 * Resolves the current brand from the signed-in account:
 * - platform admins and anonymous visitors see the platform identity;
 * - shop accounts see their own shop name, logo and contact details.
 *
 * The sidebar, splash screen, sign-in panel and invoice document all read from
 * this one cache, so a settings change propagates everywhere after invalidation.
 */
export function BrandingProvider({ children }: BrandingProviderProps) {
  const { user } = useAuth()
  const shopId = user?.shopId ?? null

  const platformQuery = useQuery({
    queryKey: brandingKeys.platform,
    queryFn: fetchPlatformBranding,
    staleTime: 5 * 60_000,
  })

  const shopQuery = useQuery({
    queryKey: brandingKeys.shop(shopId),
    queryFn: fetchShopBranding,
    enabled: Boolean(shopId),
    staleTime: 5 * 60_000,
  })

  const platform = platformQuery.data ?? fallbackPlatformBranding
  const shop = shopId ? (shopQuery.data ?? null) : null

  let branding: Branding

  if (shopId) {
    branding = {
      name: shop?.name ?? user?.shopName ?? platform.name,
      logoUrl: shop?.logoUrl ?? null,
      subtitle: "Shop workspace",
      kind: "shop",
      address: shop?.address,
      supportPhone: shop?.phone,
    }
  } else {
    branding = {
      name: platform.name,
      logoUrl: platform.logoUrl,
      subtitle: isPlatformAdmin(user) ? "Platform console" : "Repair Shop Billing",
      kind: "platform",
      supportEmail: platform.supportEmail,
      supportPhone: platform.supportPhone,
      whatsappNumber: platform.whatsappNumber,
      address: platform.address,
      pricing: platform.pricing,
    }
  }

  const value: BrandingContextValue = {
    branding,
    platform,
    shop,
    isLoading:
      platformQuery.isPending || (Boolean(shopId) && shopQuery.isPending),
  }

  return (
    <BrandingContext.Provider value={value}>
      {children}
    </BrandingContext.Provider>
  )
}
