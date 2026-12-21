import { formatCurrency } from "@/lib/format/currency"
import { cn } from "@/lib/utils"

import type {
  InvoiceHistorySummary,
  InvoiceStatusFilter,
} from "../model/invoice-history"

const statusTabOrder: Array<{
  value: InvoiceStatusFilter
  label: string
}> = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "partially-paid", label: "Partially Paid" },
  { value: "unpaid", label: "Unpaid" },
  { value: "cancelled", label: "Cancelled" },
]

interface InvoiceStatusTabsProps {
  selected: InvoiceStatusFilter
  counts: Record<InvoiceStatusFilter, number>
  summary: InvoiceHistorySummary
  onChange: (status: InvoiceStatusFilter) => void
}

/**
 * Figma status segmented control plus the invoiced/received/outstanding
 * summary. The strip scrolls horizontally on narrow phones instead of forcing
 * page-wide overflow.
 */
export function InvoiceStatusTabs({
  selected,
  counts,
  summary,
  onChange,
}: InvoiceStatusTabsProps) {
  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div className="-mx-1 max-w-full overflow-x-auto px-1 pb-1 xl:mx-0 xl:px-0 xl:pb-0">
        <div
          role="group"
          aria-label="Filter by payment status"
          className="inline-flex h-10 shrink-0 items-center rounded-control bg-border p-[3px]"
        >
          {statusTabOrder.map((tab) => {
            const active = selected === tab.value

            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(tab.value)}
                className={cn(
                  "inline-flex h-[34px] items-center gap-1.5 rounded-md px-3.5 text-body-medium whitespace-nowrap transition-colors",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  active
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "text-caption",
                    active ? "text-muted-foreground" : "text-subtle-foreground",
                  )}
                >
                  {counts[tab.value]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <dl className="flex flex-wrap items-center gap-x-5 gap-y-1.5 xl:justify-end">
        <div className="flex items-baseline gap-1.5">
          <dt className="text-caption text-muted-foreground">Invoiced</dt>
          <dd className="text-body-medium whitespace-nowrap text-foreground">
            {formatCurrency(summary.invoiced)}
          </dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt className="text-caption text-muted-foreground">Received</dt>
          <dd className="text-body-medium whitespace-nowrap text-success">
            {formatCurrency(summary.received)}
          </dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt className="text-caption text-muted-foreground">Outstanding</dt>
          <dd className="text-body-medium whitespace-nowrap text-danger">
            {formatCurrency(summary.outstanding)}
          </dd>
        </div>
      </dl>
    </div>
  )
}
