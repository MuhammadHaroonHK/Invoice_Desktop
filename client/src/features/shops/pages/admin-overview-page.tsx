import {
  ArrowRight,
  Clock3,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { KpiCard } from "@/components/ui/kpi-card"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { routes } from "@/config/routes"
import { useBranding } from "@/features/branding"
import { getErrorMessage } from "@/lib/http"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { usePlanPaymentSummary } from "@/lib/hooks/use-plan-payment-summary"
import { formatPlanPrice } from "@/lib/platform-pricing"

import { PaymentOverviewCard } from "../components/payment-overview-card"
import { useShopOverview } from "../hooks/use-shops"
import type { ShopItem } from "../model/shop"

function RecentShopRow({ shop }: { shop: ShopItem }) {
  return (
    <Link
      to={`${routes.shops}?q=${encodeURIComponent(shop.name)}`}
      className="flex items-center gap-3 border-b border-border px-5 py-3.5 transition-colors last:border-b-0 hover:bg-muted/40"
    >
      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-tile bg-primary-subtle text-primary">
        {shop.logoUrl ? (
          <img
            src={shop.logoUrl}
            alt=""
            className="size-full bg-white object-contain p-1"
            loading="lazy"
          />
        ) : (
          <Store className="size-5" aria-hidden />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-body-medium text-foreground">{shop.name}</p>
        <p className="mt-0.5 truncate text-caption text-muted-foreground">
          {shop.login
            ? `${shop.login.username} · ${shop.login.email}`
            : "No login configured"}
        </p>
      </div>

      <StatusBadge status={shop.isActive ? "active" : "inactive"} />
      <ArrowRight
        className="size-4 shrink-0 text-subtle-foreground"
        aria-hidden
      />
    </Link>
  )
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="surface-card p-5"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-4 h-8 w-32" />
            <Skeleton className="mt-3 h-3 w-20" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="surface-card p-5">
          <Skeleton className="h-5 w-32" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        </div>
        <div className="surface-card p-5">
          <Skeleton className="h-5 w-36" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Platform-admin landing page. Shop counts set the platform context; the rest
 * of the screen is focused on plan revenue and the payment review queue.
 */
export function AdminOverviewPage() {
  const { branding } = useBranding()
  useDocumentTitle(`Platform overview — ${branding.name}`)

  const query = useShopOverview()
  const summaryQuery = usePlanPaymentSummary()
  const data = query.data
  const totals = data?.totals
  const summary = summaryQuery.data
  const summaryError = summaryQuery.error
    ? getErrorMessage(summaryQuery.error)
    : undefined

  return (
    <div className="flex flex-col gap-5 px-4 pt-5 pb-8 sm:px-6 lg:px-8 lg:pt-7">
      {query.isPending || (summaryQuery.isPending && !summary) ? (
        <OverviewSkeleton />
      ) : query.isError || !totals ? (
        <div className="rounded-card border border-danger/20 bg-danger-surface p-5">
          <p className="text-body-medium text-danger">
            Could not load the platform overview
          </p>
          <p className="mt-1 text-caption text-danger/90">
            {query.error instanceof Error
              ? query.error.message
              : "Please check your connection and try again."}
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={() => {
              void query.refetch()
            }}
          >
            Try again
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Total shops"
              value={totals.shops}
              note={`${totals.activeShops} active · ${totals.inactiveShops} inactive`}
              icon={Store}
            />
            <KpiCard
              label="Total earnings"
              value={
                summary
                  ? formatPlanPrice(summary.currency, summary.allTimeEarnings)
                  : "—"
              }
              note={
                summary
                  ? `${summary.totals.approvedCount} approved payments`
                  : "Payment totals unavailable"
              }
              icon={Wallet}
            />
            <KpiCard
              label="This month"
              value={
                summary
                  ? formatPlanPrice(summary.currency, summary.monthEarnings)
                  : "—"
              }
              note="Approved earnings this month"
              icon={TrendingUp}
            />
            <KpiCard
              label="Pending review"
              value={
                summary
                  ? formatPlanPrice(
                      summary.currency,
                      summary.totals.pendingAmount,
                    )
                  : "—"
              }
              note={
                summary
                  ? `${summary.totals.pendingCount} ${
                      summary.totals.pendingCount === 1
                        ? "request"
                        : "requests"
                    } awaiting review`
                  : "Review queue unavailable"
              }
              icon={Clock3}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <section className="overflow-hidden surface-card">
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <h2 className="text-h3 text-foreground">Recent shops</h2>
                  <p className="mt-0.5 text-caption text-muted-foreground">
                    Latest shops on the platform
                  </p>
                </div>
                <Button asChild variant="secondary" size="sm">
                  <Link to={routes.shops}>
                    Manage shops
                    <ArrowRight aria-hidden />
                  </Link>
                </Button>
              </div>

              {data.recentShops.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <p className="text-body-medium text-foreground">
                    No shops yet
                  </p>
                  <p className="mt-1 text-caption text-muted-foreground">
                    Create the first shop to start onboarding billing accounts.
                  </p>
                </div>
              ) : (
                <div>
                  {data.recentShops.map((shop) => (
                    <RecentShopRow key={shop.id} shop={shop} />
                  ))}
                </div>
              )}
            </section>

            <PaymentOverviewCard
              summary={summary}
              isLoading={summaryQuery.isPending}
              errorMessage={summaryError}
              onRetry={() => {
                void summaryQuery.refetch()
              }}
            />
          </div>
        </>
      )}
    </div>
  )
}
