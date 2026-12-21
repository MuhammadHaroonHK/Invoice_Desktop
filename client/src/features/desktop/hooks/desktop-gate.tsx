import { useEffect, type ReactNode } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { FullPageLoader } from "@/components/shared/full-page-loader"
import { Button } from "@/components/ui/button"
import { TrialExpiredScreen } from "@/app/layouts/components/trial-expired-screen"
import { isDesktopRuntime } from "@/lib/desktop"
import { getErrorMessage } from "@/lib/http"

import { ShopOnboardingPage } from "../pages/shop-onboarding-page"
import { TrialWelcomePage } from "../pages/trial-welcome-page"
import { desktopKeys, useDesktopSession } from "./use-desktop-session"

interface DesktopGateProps {
  children: ReactNode
}

/**
 * Desktop-only boot gate: starts the local trial, collects shop details and
 * hard-locks the app once the trial has ended. On the web build this renders
 * its children untouched.
 */
export function DesktopGate({ children }: DesktopGateProps) {
  if (!isDesktopRuntime()) return <>{children}</>

  return <DesktopGateInner>{children}</DesktopGateInner>
}

function DesktopGateInner({ children }: DesktopGateProps) {
  const queryClient = useQueryClient()
  const sessionQuery = useDesktopSession()
  const session = sessionQuery.data
  const expiresAt = session?.trial.expiresAt ?? null

  // Refresh the gate at the exact expiry moment when the app stays open.
  useEffect(() => {
    if (!session || session.trial.status !== "active" || !expiresAt) return

    const remaining = Date.parse(expiresAt) - Date.now()

    if (remaining <= 0) {
      void queryClient.invalidateQueries({ queryKey: desktopKeys.session })
      return
    }

    const timeout = window.setTimeout(
      () => {
        void queryClient.invalidateQueries({ queryKey: desktopKeys.session })
      },
      Math.min(remaining + 1000, 2_147_483_647),
    )

    return () => window.clearTimeout(timeout)
  }, [session, expiresAt, queryClient])

  if (sessionQuery.isPending) {
    return <FullPageLoader label="Starting PrintFix…" />
  }

  if (sessionQuery.isError || !session) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-950 px-4 py-10 text-white">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white p-8 text-center text-slate-900 shadow-2xl">
          <h1 className="text-2xl font-semibold tracking-tight">
            PrintFix could not start
          </h1>
          <p className="mt-3 text-body text-slate-600">
            {getErrorMessage(
              sessionQuery.error,
              "The local app database could not be opened.",
            )}
          </p>
          <Button
            type="button"
            className="mt-6"
            onClick={() => {
              void sessionQuery.refetch()
            }}
          >
            Try again
          </Button>
        </div>
      </div>
    )
  }

  if (session.trial.status === "not_started") {
    return <TrialWelcomePage />
  }

  if (session.trial.expired || session.trial.status === "expired") {
    return <TrialExpiredScreen trialEndsAt={session.trial.expiresAt} />
  }

  if (!session.shop) {
    return <ShopOnboardingPage />
  }

  return <>{children}</>
}
