import { ArrowRight, Clock3, TrendingUp, Wallet } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { routes } from "@/config/routes"
import { formatPlanPrice } from "@/lib/platform-pricing"
import type { PlanPaymentSummary } from "@/lib/plan-payment"

function monthLabel(month: string) {
  const [year, monthNumber] = month.split("-").map(Number)

  if (!year || !monthNumber) return month

  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)))
}

function compareToLastMonth(current: number, previous: number) {
  if (previous <= 0) {
    return current > 0 ? "First earnings this month" : "No earnings yet"
  }

  const change = Math.round(((current - previous) / previous) * 100)

  if (change === 0) return "Same as last month"
  if (change > 0) return `${change}% higher than last month`
  return `${Math.abs(change)}% lower than last month`
}

function CardSkeleton() {
  return (
    <div className="space-y-5 p-5">
      <Skeleton className="h-20 w-full rounded-tile" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
      <Skeleton className="h-28 w-full" />
    </div>
  )
}

interface PaymentOverviewCardProps {
  summary: PlanPaymentSummary | undefined
  isLoading: boolean
  errorMessage?: string
  onRetry: () => void
}

/**
 * Replaces the static platform profile on the admin overview with the live
 * revenue picture: this-month earnings, the review queue, all-time earnings
 * and a six-month trend. The full ledger stays on the payments screen.
 */
export function PaymentOverviewCard({
  summary,
  isLoading,
  errorMessage,
  onRetry,
}: PaymentOverviewCardProps) {
  const currency = summary?.currency ?? "Rs"
  const monthly = summary?.monthly ?? []
  const maxEarnings = monthly.reduce(
    (max, point) => Math.max(max, point.earnings),
    0,
  )

  return (
    <section className="surface-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-h3 text-foreground">Payments</h2>
          <p className="mt-0.5 text-caption text-muted-foreground">
            Earnings and review queue
          </p>
        </div>
        <Button asChild variant="secondary" size="sm">
          <Link to={routes.adminPayments}>
            View payments
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>

      {errorMessage ? (
        <div className="p-5">
          <div className="rounded-tile border border-danger/20 bg-danger-surface p-4">
            <p className="text-caption-medium text-danger">
              Could not load payment totals
            </p>
            <p className="mt-1 text-caption text-danger/90">{errorMessage}</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-3 w-full"
            onClick={onRetry}
          >
            Try again
          </Button>
        </div>
      ) : isLoading && !summary ? (
        <CardSkeleton />
      ) : (
        <div className="space-y-5 p-5">
          <div className="rounded-tile bg-primary-subtle p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-caption text-muted-foreground">
                  This month
                </p>
                <p className="mt-1 text-display text-foreground">
                  {formatPlanPrice(currency, summary?.monthEarnings ?? 0)}
                </p>
              </div>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-primary">
                <TrendingUp className="size-4" aria-hidden />
              </span>
            </div>
            <p className="mt-2 text-caption text-muted-foreground">
              {compareToLastMonth(
                summary?.monthEarnings ?? 0,
                summary?.lastMonthEarnings ?? 0,
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-tile border border-border p-3">
              <div className="flex items-center gap-1.5 text-subtle-foreground">
                <Clock3 className="size-3.5 shrink-0" aria-hidden />
                <p className="text-caption text-muted-foreground">Pending</p>
              </div>
              <p className="mt-1.5 text-body-medium text-foreground">
                {formatPlanPrice(currency, summary?.totals.pendingAmount ?? 0)}
              </p>
              <p className="mt-0.5 text-caption text-subtle-foreground">
                {summary?.totals.pendingCount ?? 0}{" "}
                {summary?.totals.pendingCount === 1 ? "request" : "requests"}
              </p>
            </div>

            <div className="rounded-tile border border-border p-3">
              <div className="flex items-center gap-1.5 text-subtle-foreground">
                <Wallet className="size-3.5 shrink-0" aria-hidden />
                <p className="text-caption text-muted-foreground">All time</p>
              </div>
              <p className="mt-1.5 text-body-medium text-foreground">
                {formatPlanPrice(currency, summary?.allTimeEarnings ?? 0)}
              </p>
              <p className="mt-0.5 text-caption text-subtle-foreground">
                {summary?.totals.approvedCount ?? 0}{" "}
                {summary?.totals.approvedCount === 1
                  ? "approved payment"
                  : "approved payments"}
              </p>
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-caption-medium text-foreground">
                Last 6 months
              </p>
              <p className="text-caption text-subtle-foreground">
                Approved earnings
              </p>
            </div>

            <div
              role="img"
              aria-label={`Monthly approved earnings for the last six months: ${monthly
                .map(
                  (point) =>
                    `${monthLabel(point.month)} ${formatPlanPrice(
                      currency,
                      point.earnings,
                    )}`,
                )
                .join(", ")}`}
              className="mt-3 flex items-end gap-1.5"
            >
              {monthly.map((point) => {
                const height =
                  maxEarnings > 0
                    ? Math.max(4, (point.earnings / maxEarnings) * 100)
                    : 4

                return (
                  <div
                    key={point.month}
                    className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
                  >
                    <div className="flex h-16 w-full items-end overflow-hidden rounded-sm bg-muted/60">
                      <span
                        title={`${monthLabel(point.month)}: ${formatPlanPrice(
                          currency,
                          point.earnings,
                        )}`}
                        className={
                          point.earnings > 0
                            ? "w-full rounded-t-sm bg-primary transition-[height] duration-300 ease-out"
                            : "w-full rounded-t-sm bg-border-strong"
                        }
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="text-[10px] leading-3 text-subtle-foreground">
                      {monthLabel(point.month)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
