import { AlertCircle, ArrowUpRight, CreditCard } from "lucide-react"
import { useDeferredValue } from "react"
import { Link, useSearchParams } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { KpiCard } from "@/components/ui/kpi-card"
import { Skeleton } from "@/components/ui/skeleton"
import { routes } from "@/config/routes"
import { useAuth } from "@/features/auth"
import { useBranding } from "@/features/branding"
import { isDesktopRuntime } from "@/lib/desktop"
import { formatCurrency } from "@/lib/format/currency"
import { formatDate } from "@/lib/format/date"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { getErrorMessage } from "@/lib/http"

import { InvoiceStatusCard } from "../components/invoice-status-card"
import { QuickActionsCard } from "../components/quick-actions-card"
import { RecentInvoicesCard } from "../components/recent-invoices-card"
import { useDashboardReport } from "../hooks/use-dashboard-report"

const pageClassName =
  "flex flex-col gap-6 px-4 pt-6 pb-8 sm:px-6 lg:px-8 lg:pt-7"

const planLabels = {
  trial: "Free trial",
  monthly: "Monthly plan",
  "six-months": "6-month plan",
  "one-year": "1-year plan",
  lifetime: "Lifetime plan",
} as const

function CurrentPlanCard() {
  const { user } = useAuth()

  if (!user?.shopId) return null

  const planLabel = user.plan ? planLabels[user.plan] : "No active plan"
  const expiresAt = user.planExpiresAt ?? user.trialEndsAt
  const hasUpgrade = !isDesktopRuntime() && user.plan !== "lifetime"

  return (
    <section
      aria-label="Current plan"
      className="flex flex-col gap-4 rounded-card border border-primary/15 bg-primary-subtle p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
          <CreditCard className="size-5" aria-hidden />
        </span>
        <div>
          <p className="text-caption text-muted-foreground">Current plan</p>
          <p className="mt-0.5 text-body-medium text-foreground">{planLabel}</p>
          {expiresAt ? (
            <p className="mt-1 text-caption text-muted-foreground">
              {user.plan === "trial" ? "Trial ends" : "Access through"}{" "}
              {formatDate(expiresAt)}
            </p>
          ) : user.plan === "lifetime" ? (
            <p className="mt-1 text-caption text-muted-foreground">
              No expiry
            </p>
          ) : null}
        </div>
      </div>
      {hasUpgrade ? (
        <Button
          asChild
          variant="primary"
          rightIcon={ArrowUpRight}
          className="w-full sm:w-auto"
        >
          <Link to={{ pathname: routes.landing, hash: "#pricing" }}>
            Upgrade plan
          </Link>
        </Button>
      ) : null}
    </section>
  )
}

function DashboardSkeleton() {
  return (
    <div className={pageClassName} role="status" aria-label="Loading dashboard">
      <CurrentPlanCard />
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex flex-col gap-2 surface-card p-5"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-5 3xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="surface-card p-5">
          <Skeleton className="h-5 w-40" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 7 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 3xl:grid-cols-1">
          <div className="surface-card p-5">
            <Skeleton className="h-5 w-32" />
            <div className="mt-4 flex flex-col gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
          <div className="surface-card p-5">
            <Skeleton className="h-5 w-40" />
            <div className="mt-4 space-y-3">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-8 w-full" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Figma node 2:73 — authenticated billing dashboard.
 *
 * KPIs, status counts and recent invoices come from `/api/reports/dashboard`,
 * so the screen always reflects the invoices and payments in MongoDB.
 */
export function DashboardPage() {
  const { branding } = useBranding()
  useDocumentTitle(`Dashboard — ${branding.name}`)

  const [searchParams] = useSearchParams()
  const deferredSearch = useDeferredValue(searchParams.get("q") ?? "")
  const query = useDashboardReport(deferredSearch)

  if (query.isPending) {
    return <DashboardSkeleton />
  }

  if (query.isError && !query.data) {
    return (
      <div className={pageClassName}>
        <CurrentPlanCard />
        <div className="flex flex-col items-center justify-center gap-3 surface-card px-6 py-20 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-danger-surface text-danger">
            <AlertCircle className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-h3 text-foreground">
              Could not load the dashboard
            </p>
            <p className="mt-1 text-body text-muted-foreground">
              {getErrorMessage(query.error)}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              void query.refetch()
            }}
          >
            Try again
          </Button>
        </div>
      </div>
    )
  }

  const data = query.data

  if (!data) return null

  return (
    <div className={pageClassName}>
      <CurrentPlanCard />
      <section
        aria-label="Billing summary"
        aria-busy={query.isFetching || undefined}
        className="grid grid-cols-1 gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-4"
      >
        {data.kpis.map((kpi) => (
          <KpiCard
            key={kpi.label}
            label={kpi.label}
            value={formatCurrency(kpi.value)}
            note={kpi.note}
          />
        ))}
      </section>

      <div className="grid grid-cols-1 gap-5 3xl:grid-cols-[minmax(0,1fr)_320px]">
        <RecentInvoicesCard invoices={data.invoices} />

        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 3xl:grid-cols-1">
          <QuickActionsCard />
          <InvoiceStatusCard
            breakdown={data.statusBreakdown}
            totalInvoices={data.totalInvoices}
            monthLabel={data.monthLongLabel}
          />
        </div>
      </div>
    </div>
  )
}
