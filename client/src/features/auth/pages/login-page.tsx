import { Lock } from "lucide-react"
import { Navigate, useLocation } from "react-router-dom"

import { FullPageLoader } from "@/components/shared/full-page-loader"
import { AppLogo } from "@/components/shared/app-logo"
import { routes } from "@/config/routes"
import { useBranding } from "@/features/branding"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"

import { LoginBrandPanel } from "../components/login-brand-panel"
import { LoginForm } from "../components/login-form"
import { useAuth } from "../hooks/auth-context"
import { isPlatformAdmin } from "../model/auth"

interface LocationState {
  from?: string
}

/**
 * Figma `01 – Login` (node 2:2): 1440×900 split, 620px brand panel and an
 * 820px canvas column with a 440px card. Collapses to a single column below lg.
 */
export function LoginPage() {
  const { user, isLoading } = useAuth()
  const { branding } = useBranding()
  const location = useLocation()

  useDocumentTitle(`Sign in · ${branding.name}`)

  const requestedPath = (location.state as LocationState | null)?.from
  const fallback =
    user && isPlatformAdmin(user) ? routes.adminOverview : routes.dashboard
  const from =
    requestedPath && requestedPath !== routes.login ? requestedPath : fallback

  if (isLoading) {
    return (
      <FullPageLoader
        label="Checking your session…"
        brandName={branding.name}
        logoUrl={branding.logoUrl}
        subtitle={
          branding.kind === "platform"
            ? "Platform console"
            : "Shop billing system"
        }
      />
    )
  }

  if (user) {
    return <Navigate to={from} replace />
  }

  return (
    <div className="flex min-h-dvh w-full items-stretch bg-background">
      <LoginBrandPanel
        brandName={branding.name}
        logoUrl={branding.logoUrl}
        subtitle={branding.subtitle}
      />

      <section className="flex min-h-dvh flex-1 flex-col bg-background px-4 py-10 sm:px-6 lg:px-10">
        <div className="m-auto w-full max-w-[440px]">
          <div className="mb-8 lg:hidden">
            <AppLogo
              size="md"
              tone="default"
              name={branding.name}
              logoUrl={branding.logoUrl}
              subtitle={branding.subtitle}
            />
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-[0_8px_24px_0_rgba(15,23,41,0.06)] sm:p-10">
            <div className="flex flex-col gap-1.5">
              <h1 className="text-h1 text-foreground">Sign in</h1>
              <p className="text-body text-muted-foreground">
                Access your shop billing workspace or the{" "}
                <br className="hidden sm:inline" />
                platform console.
              </p>
            </div>

            <LoginForm className="mt-5" />

            <div className="mt-5 flex items-start gap-2.5 rounded-control bg-primary-subtle px-3.5 py-3">
              <Lock
                className="mt-px size-4 shrink-0 text-primary"
                strokeWidth={2.4}
                aria-hidden
              />
              <p className="text-caption text-muted-foreground">
                Shop administrators manage invoices, payments and reports.
                Platform administrators manage shops and access.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
