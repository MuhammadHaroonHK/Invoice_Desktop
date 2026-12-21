import type { ReactNode } from "react"
import { Navigate, useLocation } from "react-router-dom"

import { FullPageLoader } from "@/components/shared/full-page-loader"
import { routes } from "@/config/routes"
import { useAuth } from "@/features/auth"
import { useBranding } from "@/features/branding"

interface ProtectedRouteProps {
  children: ReactNode
}

/**
 * Session gate for authenticated app pages. Keeps the attempted path so the
 * login page can return the user there after a successful sign-in.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth()
  const { branding } = useBranding()
  const location = useLocation()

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

  if (!user) {
    return (
      <Navigate
        to={routes.login}
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <>{children}</>
}
