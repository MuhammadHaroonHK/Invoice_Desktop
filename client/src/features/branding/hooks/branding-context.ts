import { createContext, useContext } from "react"

import type { Branding, PlatformBranding, ShopBranding } from "../model/branding"

export interface BrandingContextValue {
  branding: Branding
  platform: PlatformBranding
  shop: ShopBranding | null
  isLoading: boolean
}

export const BrandingContext = createContext<BrandingContextValue | null>(null)

export function useBranding(): BrandingContextValue {
  const context = useContext(BrandingContext)

  if (!context) {
    throw new Error("useBranding must be used inside <BrandingProvider>")
  }

  return context
}
