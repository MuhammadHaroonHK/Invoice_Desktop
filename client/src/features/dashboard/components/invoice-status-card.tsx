import { StatusBadge } from "@/components/ui/status-badge"
import { cn } from "@/lib/utils"

import type {
  DashboardInvoiceStatus,
  DashboardStatusBreakdown,
} from "../model/dashboard"

interface InvoiceStatusCardProps {
  breakdown: DashboardStatusBreakdown[]
  totalInvoices: number
  monthLabel: string
}

const barColors: Record<DashboardInvoiceStatus, string> = {
  paid: "bg-success",
  "partially-paid": "bg-warning",
  unpaid: "bg-destructive",
  cancelled: "bg-subtle-foreground",
}

/**
 * Invoice status distribution for the current month. Bar lengths are the
 * status count as a percentage of all invoices in the period.
 */
export function InvoiceStatusCard({
  breakdown,
  totalInvoices,
  monthLabel,
}: InvoiceStatusCardProps) {
  return (
    <section className="surface-card px-5 py-5 sm:px-6">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-h3 text-foreground">Invoice status</h2>
        <p className="text-caption text-muted-foreground">
          {monthLabel} · {totalInvoices} invoices
        </p>
      </div>

      <div className="mt-4 flex flex-col gap-4">
        {breakdown.map((item) => {
          const percentage =
            totalInvoices > 0 ? (item.count / totalInvoices) * 100 : 0

          return (
            <div key={item.status} className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <StatusBadge status={item.status} />
                <span className="flex-1" aria-hidden />
                <span className="text-body-medium text-foreground">
                  {item.count}
                </span>
              </div>

              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                aria-hidden
              >
                <div
                  className={cn(
                    "h-full rounded-full transition-[width]",
                    barColors[item.status],
                  )}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
