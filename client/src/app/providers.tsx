import { QueryClientProvider } from "@tanstack/react-query"
import type { ReactNode } from "react"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AuthProvider } from "@/features/auth/hooks/auth-provider"
import { BrandingProvider } from "@/features/branding"
import { DesktopGate } from "@/features/desktop"
import { queryClient } from "@/lib/query-client"

interface AppProvidersProps {
  children: ReactNode
}

/**
 * All global providers live here, in one place, in a fixed order:
 * query cache → auth session → tooltip context → toast viewport.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrandingProvider>
          <TooltipProvider delayDuration={200}>
            <DesktopGate>{children}</DesktopGate>
            <Toaster position="top-right" richColors closeButton />
          </TooltipProvider>
        </BrandingProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
