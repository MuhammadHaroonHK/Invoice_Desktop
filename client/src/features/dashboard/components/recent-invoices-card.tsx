import { SearchX } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import { invoiceDetailPath, routes } from "@/config/routes"
import { formatCurrency } from "@/lib/format/currency"
import { formatDate } from "@/lib/format/date"
import { cn } from "@/lib/utils"

import type { DashboardInvoice } from "../model/dashboard"

interface RecentInvoicesCardProps {
  invoices: DashboardInvoice[]
}

const rowGrid =
  "grid items-center gap-3 px-5 3xl:gap-4 3xl:px-6"

const rowColumns =
  "grid-cols-[112px_minmax(0,1fr)_84px_80px_76px_100px] 3xl:grid-cols-[130px_minmax(0,1fr)_100px_96px_90px_116px]"

/**
 * Recent invoices table. The six-column layout is used from `md` up; below
 * that the rows become compact cards so no page-level horizontal scrolling is
 * required on phones.
 */
export function RecentInvoicesCard({ invoices }: RecentInvoicesCardProps) {
  return (
    <section
      aria-labelledby="recent-invoices-title"
      className="min-w-0 self-start overflow-hidden surface-card"
    >
      <div className="flex items-center gap-3 py-4 pr-3 pl-4 sm:pr-4 sm:pl-6">
        <div className="min-w-0 flex-1">
          <h2
            id="recent-invoices-title"
            className="text-h2 text-foreground"
          >
            Recent invoices
          </h2>
          <p className="mt-0.5 text-caption text-muted-foreground">
            Latest 7 invoices issued
          </p>
        </div>

        <Button
          asChild
          variant="ghost"
          className="shrink-0 px-3"
        >
          <Link to={routes.invoiceHistory}>
            <span className="hidden sm:inline">View all invoices</span>
            <span className="sm:hidden">View all</span>
          </Link>
        </Button>
      </div>

      <div className="h-px w-full bg-border" aria-hidden />

      {invoices.length === 0 ? (
        <div className="flex min-h-40 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
          <SearchX className="size-5 text-subtle-foreground" aria-hidden />
          <p className="text-body text-muted-foreground">
            No invoices match your search.
          </p>
        </div>
      ) : (
        <>
          <div
            role="table"
            aria-label="Recent invoices"
            className="hidden md:block"
          >
            <div role="rowgroup">
              <div
                role="row"
                className={cn(
                  "h-11 border-b border-border bg-muted",
                  rowGrid,
                  rowColumns,
                )}
              >
                <div role="columnheader" className="text-caption-medium text-muted-foreground">
                  Invoice #
                </div>
                <div role="columnheader" className="text-caption-medium text-muted-foreground">
                  Customer
                </div>
                <div role="columnheader" className="text-caption-medium text-muted-foreground">
                  Date
                </div>
                <div role="columnheader" className="text-right text-caption-medium text-muted-foreground">
                  Amount
                </div>
                <div role="columnheader" className="text-right text-caption-medium text-muted-foreground">
                  Balance
                </div>
                <div role="columnheader" className="text-caption-medium text-muted-foreground">
                  Status
                </div>
              </div>
            </div>

            <div role="rowgroup">
              {invoices.map((invoice) => {
                const hasBalance =
                  invoice.balance !== null && invoice.balance > 0

                return (
                  <div
                    key={invoice.number}
                    role="row"
                    className={cn(
                      "h-14 border-b border-border last:border-b-0",
                      "transition-colors hover:bg-muted/60",
                      rowGrid,
                      rowColumns,
                    )}
                  >
                    <div role="cell" className="min-w-0">
                      <Link
                        to={invoiceDetailPath(invoice.number)}
                        className="block truncate text-body-medium text-primary hover:underline"
                      >
                        {invoice.number}
                      </Link>
                    </div>

                    <div
                      role="cell"
                      className="min-w-0 truncate text-body text-foreground"
                      title={invoice.customer}
                    >
                      {invoice.customer}
                    </div>

                    <div role="cell" className="text-body whitespace-nowrap text-muted-foreground">
                      {formatDate(invoice.date)}
                    </div>

                    <div role="cell" className="text-right text-body-medium whitespace-nowrap text-foreground">
                      {formatCurrency(invoice.amount)}
                    </div>

                    <div
                      role="cell"
                      className={cn(
                        "text-right text-body whitespace-nowrap",
                        hasBalance ? "text-danger" : "text-subtle-foreground",
                      )}
                    >
                      {invoice.balance === null
                        ? "—"
                        : formatCurrency(invoice.balance)}
                    </div>

                    <div role="cell">
                      <StatusBadge status={invoice.status} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="md:hidden">
            {invoices.map((invoice) => {
              const hasBalance =
                invoice.balance !== null && invoice.balance > 0

              return (
                <Link
                  key={invoice.number}
                  to={invoiceDetailPath(invoice.number)}
                  className="block border-b border-border px-4 py-3.5 transition-colors last:border-b-0 hover:bg-muted/60"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-body-medium text-primary">
                      {invoice.number}
                    </span>
                    <StatusBadge status={invoice.status} />
                  </div>

                  <p className="mt-1 truncate text-body text-foreground">
                    {invoice.customer}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-caption text-muted-foreground">
                      {formatDate(invoice.date)}
                    </span>
                    <span className="text-body-medium text-foreground">
                      {formatCurrency(invoice.amount)}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-3">
                    <span className="text-caption text-muted-foreground">
                      Balance
                    </span>
                    <span
                      className={cn(
                        "text-caption",
                        hasBalance
                          ? "font-medium text-danger"
                          : "text-subtle-foreground",
                      )}
                    >
                      {invoice.balance === null
                        ? "—"
                        : formatCurrency(invoice.balance)}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
