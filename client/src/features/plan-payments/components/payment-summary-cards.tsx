import {
  CalendarRange,
  Clock3,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react"

import { KpiCard } from "@/components/ui/kpi-card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatPlanPrice } from "@/lib/platform-pricing"
import type { PlanPaymentSummary } from "@/lib/plan-payment"

function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`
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

function SummarySkeletonCard({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <div className="flex h-[126px] flex-col gap-2 surface-card p-5">
      <div className="flex items-center gap-1.5">
        <Icon className="size-4 shrink-0 text-subtle-foreground" aria-hidden />
        <Skeleton className="h-4 w-24" />
      </div>
      <Skeleton className="h-9 w-32" />
      <Skeleton className="h-4 w-40" />
    </div>
  )
}

interface PaymentSummaryCardsProps {
  summary: PlanPaymentSummary | undefined
  isLoading: boolean
  rangeLabel: string
}

/**
 * Earnings and queue cards for the payments screen. Values always follow the
 * selected date range; today and this-month tiles stay period-based so an
 * admin can compare the filtered view with overall performance.
 */
export function PaymentSummaryCards({
  summary,
  isLoading,
  rangeLabel,
}: PaymentSummaryCardsProps) {
  if (isLoading && !summary) {
    return (
      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Loading payment summary"
      >
        <SummarySkeletonCard icon={Wallet} />
        <SummarySkeletonCard icon={TrendingUp} />
        <SummarySkeletonCard icon={CalendarRange} />
        <SummarySkeletonCard icon={Clock3} />
      </div>
    )
  }

  const currency = summary?.currency ?? "Rs"
  const totals = summary?.totals
  const hasRange = Boolean(summary?.range.from || summary?.range.to)

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Earnings"
        value={formatPlanPrice(currency, totals?.earnings ?? 0)}
        note={`${plural(totals?.approvedCount ?? 0, "approved payment")} · ${rangeLabel}`}
        icon={Wallet}
      />
      <KpiCard
        label="Today's earning"
        value={formatPlanPrice(currency, summary?.todayEarnings ?? 0)}
        note="Approved payments received today"
        icon={TrendingUp}
      />
      <KpiCard
        label="This month"
        value={formatPlanPrice(currency, summary?.monthEarnings ?? 0)}
        note={compareToLastMonth(
          summary?.monthEarnings ?? 0,
          summary?.lastMonthEarnings ?? 0,
        )}
        icon={CalendarRange}
      />
      <KpiCard
        label="Pending review"
        value={formatPlanPrice(currency, totals?.pendingAmount ?? 0)}
        note={
          hasRange
            ? `${plural(totals?.pendingCount ?? 0, "request")} in this range`
            : `${plural(totals?.pendingCount ?? 0, "request")} awaiting review`
        }
        icon={Clock3}
      />
    </div>
  )
}
