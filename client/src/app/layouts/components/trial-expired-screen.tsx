import { CalendarClock, LogOut, Power, Sparkles } from "lucide-react"
import { useState } from "react"

import { AppLogo } from "@/components/shared/app-logo"
import { Button } from "@/components/ui/button"
import { routes } from "@/config/routes"
import { useAuth } from "@/features/auth"
import { useBranding } from "@/features/branding"
import { isDesktopRuntime, quitDesktopApp } from "@/lib/desktop"
import { formatDate } from "@/lib/format/date"

interface TrialExpiredScreenProps {
  /** Explicit expiry timestamp, used by the desktop boot gate. */
  trialEndsAt?: string | null
}

/**
 * Blocking upgrade prompt for self-serve shops whose trial has elapsed. It is
 * rendered by the shared authenticated layout or the desktop boot gate, so no
 * dashboard page or API data is mounted behind it.
 */
export function TrialExpiredScreen({
  trialEndsAt,
}: TrialExpiredScreenProps = {}) {
  const { user, logout, clearSession } = useAuth()
  const { branding } = useBranding()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const desktop = isDesktopRuntime()
  const expiresAt = trialEndsAt ?? user?.trialEndsAt ?? null

  async function handleSignOut() {
    setIsSigningOut(true)

    try {
      await logout()
    } catch {
      clearSession()
    } finally {
      window.location.assign(routes.login)
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-slate-950 px-4 py-10 text-white">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(37,99,235,0.4),transparent_34%),radial-gradient(circle_at_84%_24%,rgba(16,185,129,0.2),transparent_32%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="trial-expired-title"
        className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-white p-6 text-slate-900 shadow-[0_30px_100px_-20px_rgba(0,0,0,0.75)] sm:p-8"
      >
        <AppLogo
          tone="default"
          size="md"
          name={branding.name}
          logoUrl={branding.logoUrl}
          subtitle={desktop ? "Offline desktop edition" : "Shop workspace"}
        />

        <div className="mt-7 flex size-14 items-center justify-center rounded-2xl bg-warning-surface text-warning">
          <CalendarClock className="size-7" aria-hidden />
        </div>

        <h1
          id="trial-expired-title"
          className="mt-5 text-2xl font-semibold tracking-tight text-balance text-slate-950 sm:text-3xl"
        >
          {desktop ? "Your free trial has ended" : "Your plan has expired"}
        </h1>
        <p className="mt-3 text-body leading-6 text-slate-600">
          {desktop
            ? expiresAt
              ? `Your 7-day free trial of ${branding.name} ended on ${formatDate(expiresAt)}. The app is locked until a new license is activated.`
              : `Your 7-day free trial of ${branding.name} has ended. The app is locked until a new license is activated.`
            : expiresAt
              ? `Your access to ${branding.name} expired on ${formatDate(expiresAt)}. Contact your platform administrator to renew or upgrade your plan.`
              : `Your access to ${branding.name} has expired. Contact your platform administrator to renew or upgrade your plan.`}
        </p>

        <div className="mt-5 flex items-start gap-2.5 rounded-control bg-primary-subtle px-3.5 py-3">
          <Sparkles
            className="mt-0.5 size-4 shrink-0 text-primary"
            aria-hidden
          />
          <p className="text-caption text-muted-foreground">
            {desktop
              ? "Your shop details, invoices and reports are safe on this computer. They will be waiting when a new license is activated."
              : "Your shop details, invoices and reports are safe. They will be waiting when you activate a plan."}
          </p>
        </div>

        {desktop ? (
          <div className="mt-7 flex justify-end">
            <Button
              type="button"
              variant="primary"
              leftIcon={Power}
              onClick={quitDesktopApp}
            >
              Close PrintFix
            </Button>
          </div>
        ) : (
          <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              leftIcon={LogOut}
              loading={isSigningOut}
              onClick={() => {
                void handleSignOut()
              }}
            >
              Sign out
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                window.location.assign(`${routes.landing}#pricing`)
              }}
            >
              See plans
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
