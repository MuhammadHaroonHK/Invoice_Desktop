import { AlertCircle, Download, Eye, SearchX } from "lucide-react"
import type { KeyboardEvent, ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { formatCurrency } from "@/lib/format/currency"
import { formatDate } from "@/lib/format/date"
import { cn } from "@/lib/utils"

import type { InvoiceHistoryRow } from "../model/invoice-history"

const tableGrid = "grid items-center gap-x-2 px-6 xl:px-8 3xl:gap-x-3"

const tableColumns =
  "lg:grid-cols-[118px_minmax(0,1fr)_86px_96px_108px_52px] xl:grid-cols-[118px_minmax(0,1fr)_90px_48px_96px_80px_76px_110px_52px] 3xl:grid-cols-[132px_minmax(0,1fr)_108px_60px_110px_92px_90px_120px_64px]"

function handleRowKeyDown<T extends HTMLElement>(
  event: KeyboardEvent<T>,
  action: () => void,
) {
  if (event.target !== event.currentTarget) return
  if (event.key !== "Enter" && event.key !== " ") return

  event.preventDefault()
  action()
}

interface InvoiceHistoryTableProps {
  rows: InvoiceHistoryRow[]
  onViewInvoice: (invoice: InvoiceHistoryRow) => void
  onDownloadInvoice: (invoice: InvoiceHistoryRow) => void
  /** Initial load; renders table-shaped skeletons. */
  isLoading?: boolean
  /** Background refetch while previous rows remain visible. */
  isFetching?: boolean
  errorMessage?: string
  onRetry?: () => void
  /** Pagination footer rendered inside the table card. */
  footer?: ReactNode
}

function InvoiceActions({
  invoice,
  onViewInvoice,
  onDownloadInvoice,
}: {
  invoice: InvoiceHistoryRow
  onViewInvoice: (invoice: InvoiceHistoryRow) => void
  onDownloadInvoice: (invoice: InvoiceHistoryRow) => void
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onViewInvoice(invoice)
        }}
        aria-label={`View ${invoice.number}`}
        className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
      >
        <Eye className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onDownloadInvoice(invoice)
        }}
        aria-label={`Download ${invoice.number} as PDF`}
        className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
      >
        <Download className="size-4" aria-hidden />
      </button>
    </div>
  )
}

function ResultSummary({
  invoice,
  label,
  align = "left",
}: {
  invoice: InvoiceHistoryRow
  label: string
  align?: "left" | "right"
}) {
  const value =
    label === "Balance" && invoice.balance === null
      ? "—"
      : formatCurrency(
          label === "Paid"
            ? invoice.paidAmount
            : label === "Balance"
              ? (invoice.balance ?? 0)
              : invoice.grandTotal,
        )

  const valueTone =
    label === "Paid"
      ? invoice.paidAmount > 0
        ? "text-success"
        : "text-subtle-foreground"
      : label === "Balance"
        ? invoice.balance !== null && invoice.balance > 0
          ? "text-danger"
          : "text-subtle-foreground"
        : "text-foreground"

  return (
    <div className={cn(align === "right" && "text-right")}>
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "text-body-medium whitespace-nowrap",
          valueTone,
        )}
      >
        {value}
      </dd>
    </div>
  )
}

function TableSkeleton() {
  return (
    <>
      <div className="hidden h-11 border-b border-border bg-muted lg:block" />

      <div className="hidden lg:block">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className={cn(
              "grid h-[60px] items-center gap-x-2 border-b border-border px-6 last:border-b-0 xl:px-8 3xl:gap-x-3",
              tableColumns,
            )}
          >
            {Array.from({ length: 9 }, (_, cell) => (
              <Skeleton
                key={cell}
                className={cn("h-4", cell === 1 ? "w-full" : "w-16")}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="divide-y divide-border lg:hidden">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="px-4 py-4 sm:px-6">
            <div className="flex items-start justify-between gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-16" />
            </div>
            <Skeleton className="mt-2 h-3 w-40" />
            <div className="mt-4 grid grid-cols-3 gap-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

/**
 * Invoice history table. At 1440px it mirrors the nine Figma columns; from
 * 1024–1279px the date, totals, balance, status and actions remain in a
 * compact seven-column table, and below 1024px each invoice becomes a card so
 * the page never scrolls horizontally.
 */
export function InvoiceHistoryTable({
  rows,
  onViewInvoice,
  onDownloadInvoice,
  isLoading = false,
  isFetching = false,
  errorMessage,
  onRetry,
  footer,
}: InvoiceHistoryTableProps) {
  const hideRows = isLoading || Boolean(errorMessage)

  return (
    <section
      aria-labelledby="invoice-history-table-title"
      aria-busy={isFetching || isLoading || undefined}
      className="overflow-hidden surface-card"
    >
      <h2 id="invoice-history-table-title" className="sr-only">
        Invoice history results
      </h2>

      {isLoading ? <TableSkeleton /> : null}

      {!isLoading && errorMessage ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-danger-surface text-danger">
            <AlertCircle className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-h3 text-foreground">
              Could not load invoice history
            </p>
            <p className="mt-1 text-body text-muted-foreground">
              {errorMessage}
            </p>
          </div>
          {onRetry ? (
            <Button type="button" variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
        </div>
      ) : null}

      {!hideRows ? (
        <>
      <div className="hidden lg:block" role="table" aria-label="Invoice history">
        <div role="rowgroup">
          <div
            role="row"
            className={cn(
              "h-11 border-b border-border bg-muted",
              tableGrid,
              tableColumns,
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
            <div
              role="columnheader"
              className="hidden text-center text-caption-medium text-muted-foreground xl:block"
            >
              Lines
            </div>
            <div role="columnheader" className="text-caption-medium text-muted-foreground">
              Grand total
            </div>
            <div
              role="columnheader"
              className="hidden text-right text-caption-medium text-muted-foreground xl:block"
            >
              Paid
            </div>
            <div
              role="columnheader"
              className="hidden text-right text-caption-medium text-muted-foreground xl:block"
            >
              Balance
            </div>
            <div role="columnheader" className="text-caption-medium text-muted-foreground">
              Status
            </div>
            <div role="columnheader" className="text-right text-caption-medium text-muted-foreground">
              Actions
            </div>
          </div>
        </div>

        <div role="rowgroup">
          {rows.map((invoice) => (
            <div
              key={invoice.number}
              role="row"
              tabIndex={0}
              onClick={() => onViewInvoice(invoice)}
              onKeyDown={(event) =>
                handleRowKeyDown(event, () => onViewInvoice(invoice))
              }
              className={cn(
                "h-[60px] cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-primary-subtle focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring",
                tableGrid,
                tableColumns,
              )}
            >
              <div role="cell" className="min-w-0">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    onViewInvoice(invoice)
                  }}
                  className="block max-w-full truncate text-left text-body-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {invoice.number}
                </button>
              </div>

              <div role="cell" className="min-w-0">
                <p
                  className="truncate text-body text-foreground"
                  title={invoice.customer}
                >
                  {invoice.customer}
                </p>
                <p className="truncate text-caption text-subtle-foreground">
                  {invoice.phone}
                </p>
              </div>

              <div role="cell" className="whitespace-nowrap text-body text-muted-foreground">
                {formatDate(invoice.date)}
              </div>

              <div
                role="cell"
                className="hidden text-center text-body text-muted-foreground xl:block"
              >
                {invoice.lineCount}
              </div>

              <div role="cell" className="min-w-0">
                <p className="whitespace-nowrap text-body-medium text-foreground">
                  {formatCurrency(invoice.grandTotal)}
                </p>
                <p
                  className={cn(
                    "truncate text-caption whitespace-nowrap xl:hidden",
                    invoice.balance !== null && invoice.balance > 0
                      ? "text-danger"
                      : "text-subtle-foreground",
                  )}
                >
                  Bal{" "}
                  {invoice.balance === null
                    ? "—"
                    : formatCurrency(invoice.balance)}
                </p>
              </div>

              <div
                role="cell"
                className={cn(
                  "hidden text-right text-body-medium whitespace-nowrap xl:block",
                  invoice.paidAmount > 0
                    ? "text-success"
                    : "text-subtle-foreground",
                )}
              >
                {formatCurrency(invoice.paidAmount)}
              </div>

              <div
                role="cell"
                className={cn(
                  "hidden text-right text-body-medium whitespace-nowrap xl:block",
                  invoice.balance !== null && invoice.balance > 0
                    ? "text-danger"
                    : "text-subtle-foreground",
                )}
              >
                {invoice.balance === null
                  ? "—"
                  : formatCurrency(invoice.balance)}
              </div>

              <div role="cell">
                <StatusBadge status={invoice.status} />
              </div>

              <div role="cell">
                <InvoiceActions
                  invoice={invoice}
                  onViewInvoice={onViewInvoice}
                  onDownloadInvoice={onDownloadInvoice}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:hidden">
        {rows.map((invoice) => (
          <article
            key={invoice.number}
            tabIndex={0}
            onClick={() => onViewInvoice(invoice)}
            onKeyDown={(event) =>
              handleRowKeyDown(event, () => onViewInvoice(invoice))
            }
            className="cursor-pointer border-b border-border px-4 py-4 transition-colors last:border-b-0 hover:bg-primary-subtle/40 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring sm:px-6"
          >
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onViewInvoice(invoice)
                }}
                className="min-w-0 truncate text-left text-body-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {invoice.number}
              </button>
              <StatusBadge status={invoice.status} className="shrink-0" />
            </div>

            <div className="mt-1.5 min-w-0">
              <p className="truncate text-body text-foreground">
                {invoice.customer}
              </p>
              <p className="truncate text-caption text-subtle-foreground">
                {invoice.phone}
              </p>
            </div>

            <p className="mt-3 border-t border-border pt-3 text-caption text-muted-foreground">
              {formatDate(invoice.date)} · {invoice.lineCount}{" "}
              {invoice.lineCount === 1 ? "line" : "lines"}
            </p>

            <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2">
              <ResultSummary invoice={invoice} label="Grand total" />
              <ResultSummary invoice={invoice} label="Paid" align="right" />
              <ResultSummary invoice={invoice} label="Balance" align="right" />
            </dl>

            <div className="mt-3 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={(event) => {
                  event.stopPropagation()
                  onViewInvoice(invoice)
                }}
                leftIcon={Eye}
                className="h-8 px-2 text-caption-medium"
              >
                View
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={(event) => {
                  event.stopPropagation()
                  onDownloadInvoice(invoice)
                }}
                leftIcon={Download}
                className="h-8 px-2 text-caption-medium"
              >
                Download PDF
              </Button>
            </div>
          </article>
        ))}
      </div>
        </>
      ) : null}

      {!hideRows && rows.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-muted">
            <SearchX className="size-5 text-subtle-foreground" aria-hidden />
          </span>
          <p className="text-body-medium text-foreground">
            No invoices match your filters.
          </p>
          <p className="max-w-sm text-caption text-muted-foreground">
            Try a different invoice number, customer, date range or payment
            status.
          </p>
        </div>
      ) : null}

      {!hideRows ? footer : null}
    </section>
  )
}
