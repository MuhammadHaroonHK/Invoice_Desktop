import { useMemo, useState } from "react"
import { AlertCircle, Check, Clock3, RefreshCw, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import { TablePagination } from "@/components/ui/table-pagination"
import { useBranding } from "@/features/branding"
import { formatDate, formatDateTime, parseDateInputValue } from "@/lib/format/date"
import { getErrorMessage } from "@/lib/http"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { usePlanPaymentSummary } from "@/lib/hooks/use-plan-payment-summary"
import type {
  PlanPayment,
  PlanPaymentStatusFilter,
} from "@/lib/plan-payment"
import { cn } from "@/lib/utils"

import { PaymentFilters } from "../components/payment-filters"
import { PaymentSummaryCards } from "../components/payment-summary-cards"
import { PlanPaymentReviewDialog } from "../components/plan-payment-review-dialog"
import { usePlanPayments, useReviewPlanPayment } from "../hooks/use-plan-payments"
import {
  resolvePaymentRange,
  type PaymentRange,
} from "../model/payment-range"

const PAGE_SIZE = 10

const filters: Array<{ value: PlanPaymentStatusFilter; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All requests" },
]

function PaymentStatus({ payment }: { payment: PlanPayment }) {
  if (payment.status === "approved") {
    return <StatusBadge status="active" label="Approved" />
  }
  if (payment.status === "rejected") {
    return <StatusBadge status="inactive" label="Rejected" />
  }
  if (payment.status === "processing") {
    return <StatusBadge status="draft" label="Activating" />
  }
  return <StatusBadge status="draft" label="Pending review" />
}

function PaymentCard({
  payment,
  onReview,
}: {
  payment: PlanPayment
  onReview: (payment: PlanPayment) => void
}) {
  const reviewInProgress = payment.status === "processing"

  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-body-medium text-foreground">
            {payment.shopName}
          </p>
          <p className="mt-1 break-all text-caption text-muted-foreground">
            {payment.submitterName} · {payment.submitterEmail}
          </p>
        </div>
        <PaymentStatus payment={payment} />
      </header>

      <div className="grid min-w-0 gap-3 rounded-xl bg-muted/35 p-3 sm:grid-cols-2">
        <div>
          <p className="text-caption text-muted-foreground">Plan requested</p>
          <p className="mt-1 text-caption-medium text-foreground">
            {payment.planName} · {payment.currency}{" "}
            {payment.amount.toLocaleString("en-PK", {
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-caption text-muted-foreground">Submitted</p>
          <p className="mt-1 text-caption-medium text-foreground">
            {formatDateTime(payment.createdAt)}
          </p>
        </div>
      </div>

      <div className="grid min-w-0 gap-x-5 gap-y-3 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="text-caption text-muted-foreground">Payer bank</p>
          <p className="mt-1 break-words text-caption-medium text-foreground">
            {payment.bankName}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-caption text-muted-foreground">Account holder</p>
          <p className="mt-1 break-words text-caption-medium text-foreground">
            {payment.accountHolderName}
          </p>
        </div>
        {payment.accountNumber ? (
          <div className="min-w-0">
            <p className="text-caption text-muted-foreground">Account number</p>
            <p className="mt-1 break-all text-caption-medium text-foreground">
              {payment.accountNumber}
            </p>
          </div>
        ) : null}
        {payment.iban ? (
          <div className="min-w-0">
            <p className="text-caption text-muted-foreground">IBAN</p>
            <p className="mt-1 break-all text-caption-medium text-foreground">
              {payment.iban}
            </p>
          </div>
        ) : null}
        {payment.transactionReference ? (
          <div className="min-w-0 sm:col-span-2">
            <p className="text-caption text-muted-foreground">
              Transaction reference
            </p>
            <p className="mt-1 break-all text-caption-medium text-foreground">
              {payment.transactionReference}
            </p>
          </div>
        ) : null}
      </div>

      <footer className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="inline-flex items-center gap-1.5 text-caption text-muted-foreground">
          {payment.status === "approved" ? (
            <Check className="size-3.5 text-success" aria-hidden />
          ) : payment.status === "rejected" ? (
            <X className="size-3.5 text-muted-foreground" aria-hidden />
          ) : (
            <Clock3 className="size-3.5 text-warning" aria-hidden />
          )}
          {payment.status === "approved"
            ? `Reviewed ${payment.reviewedAt ? formatDateTime(payment.reviewedAt) : ""}`
            : payment.status === "rejected"
              ? `Rejected ${payment.reviewedAt ? formatDateTime(payment.reviewedAt) : ""}`
              : reviewInProgress
                ? "Plan activation in progress"
                : "Awaiting administrator review"}
        </span>
        <Button
          type="button"
          variant={
            payment.status === "pending" || reviewInProgress
              ? "primary"
              : "secondary"
          }
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => onReview(payment)}
        >
          {payment.status === "pending"
            ? "Review payment"
            : reviewInProgress
              ? "Continue activation"
              : "View details"}
        </Button>
      </footer>
    </article>
  )
}

function rangeLabel(range: PaymentRange) {
  if (!range.from && !range.to) return "All time"
  if (range.from && range.to) {
    return `${formatDate(parseDateInputValue(range.from))} – ${formatDate(
      parseDateInputValue(range.to),
    )}`
  }
  if (range.from) {
    return `From ${formatDate(parseDateInputValue(range.from))}`
  }
  return `Until ${formatDate(parseDateInputValue(range.to))}`
}

export function PlanPaymentsPage() {
  const { branding } = useBranding()
  useDocumentTitle(`Payments — ${branding.name}`)

  const [status, setStatus] = useState<PlanPaymentStatusFilter>("pending")
  const [page, setPage] = useState(1)
  const [range, setRange] = useState<PaymentRange>(() =>
    resolvePaymentRange("this-month"),
  )
  const [reviewTarget, setReviewTarget] = useState<PlanPayment | null>(null)

  const rangeInput = useMemo(
    () => ({
      from: range.from || undefined,
      to: range.to || undefined,
    }),
    [range.from, range.to],
  )
  const query = usePlanPayments(status, page, PAGE_SIZE, rangeInput)
  const summaryQuery = usePlanPaymentSummary(rangeInput)
  const reviewMutation = useReviewPlanPayment()
  const data = query.data
  const summary = summaryQuery.data
  const label = rangeLabel(range)
  const errorMessage = query.error ? getErrorMessage(query.error) : undefined
  const summaryError = summaryQuery.error
    ? getErrorMessage(summaryQuery.error)
    : undefined

  function changeStatus(value: PlanPaymentStatusFilter) {
    setStatus(value)
    setPage(1)
  }

  function changeFrom(value: string) {
    setRange((current) => ({
      from: value,
      // Keep the range valid when the start moves past the current end.
      to: current.to && value > current.to ? value : current.to,
    }))
    setPage(1)
  }

  function changeTo(value: string) {
    setRange((current) => ({
      // Keep the range valid when the end moves before the current start.
      from: current.from && value < current.from ? value : current.from,
      to: value,
    }))
    setPage(1)
  }

  function resetRange() {
    setRange(resolvePaymentRange("this-month"))
    setPage(1)
  }

  function showAllTime() {
    setRange({ from: "", to: "" })
    setPage(1)
  }

  function refresh() {
    void query.refetch()
    void summaryQuery.refetch()
  }

  async function handleReview(decision: "approve" | "reject") {
    if (!reviewTarget) return

    try {
      const result = await reviewMutation.mutateAsync({
        id: reviewTarget.id,
        decision,
      })
      toast.success(
        decision === "approve" ? "Payment approved" : "Payment rejected",
        {
          description:
            decision === "approve"
              ? `${reviewTarget.planName} has been activated for ${reviewTarget.shopName}.`
              : `No plan was activated for ${reviewTarget.shopName}.`,
        },
      )
      setReviewTarget(null)
      if (result.status === "approved") {
        void query.refetch()
        void summaryQuery.refetch()
      }
    } catch (error) {
      toast.error(
        decision === "approve"
          ? "Could not approve payment"
          : "Could not reject payment",
        { description: getErrorMessage(error) },
      )
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 pt-5 pb-8 sm:px-6 lg:px-8 lg:pt-7">
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <h1 className="text-h2 text-foreground">Plan payments</h1>
          <p className="mt-1 max-w-2xl text-caption leading-5 text-muted-foreground">
            Track platform earnings, review transfer screenshots and activate
            shop plans. Use the period controls to compare monthly revenue.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          className="w-full shrink-0 sm:w-auto"
          onClick={refresh}
          loading={query.isFetching || summaryQuery.isFetching}
        >
          <RefreshCw aria-hidden />
          Refresh
        </Button>
      </section>

      {summary || summaryQuery.isPending ? (
        <PaymentSummaryCards
          summary={summary}
          isLoading={summaryQuery.isPending}
          rangeLabel={label}
        />
      ) : null}

      {summaryError ? (
        <div className="flex flex-col gap-3 rounded-card border border-danger/20 bg-danger-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 size-5 shrink-0 text-danger"
              aria-hidden
            />
            <div>
              <p className="text-body-medium text-danger">
                Could not load payment totals
              </p>
              <p className="mt-0.5 text-caption text-danger/90">
                {summaryError}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              void summaryQuery.refetch()
            }}
          >
            Try again
          </Button>
        </div>
      ) : null}

      <PaymentFilters
        from={range.from}
        to={range.to}
        onFromChange={changeFrom}
        onToChange={changeTo}
        onReset={resetRange}
      />

      <nav
        aria-label="Filter payment requests"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {filters.map((filter) => {
          const count = data?.counts[filter.value]

          return (
            <button
              key={filter.value}
              type="button"
              aria-pressed={status === filter.value}
              onClick={() => changeStatus(filter.value)}
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-caption-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                status === filter.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {filter.label}
              {count !== undefined ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    status === filter.value
                      ? "bg-white/15"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {count}
                </span>
              ) : null}
            </button>
          )
        })}
      </nav>

      {errorMessage ? (
        <div className="flex flex-col gap-3 rounded-card border border-danger/20 bg-danger-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 size-5 shrink-0 text-danger"
              aria-hidden
            />
            <div>
              <p className="text-body-medium text-danger">
                Could not load payment requests
              </p>
              <p className="mt-0.5 text-caption text-danger/90">
                {errorMessage}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              void query.refetch()
            }}
          >
            Try again
          </Button>
        </div>
      ) : query.isPending ? (
        <div className="grid gap-4 xl:grid-cols-2" aria-label="Loading payments">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-2xl border border-border bg-muted/40"
            />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <>
          <div
            aria-busy={query.isFetching || undefined}
            className={cn(
              "grid min-w-0 gap-4 transition-opacity xl:grid-cols-2",
              query.isFetching && "opacity-60",
            )}
          >
            {data.items.map((payment) => (
              <PaymentCard
                key={payment.id}
                payment={payment}
                onReview={setReviewTarget}
              />
            ))}
          </div>
          <TablePagination
            appearance="outlined"
            page={data.page}
            totalPages={data.totalPages}
            totalItems={data.total}
            pageSize={data.pageSize}
            onPageChange={setPage}
            itemLabel="payment request"
            ariaLabel="Payment requests pagination"
          />
        </>
      ) : (
        <section className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-5 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-subtle text-primary">
            <Clock3 className="size-5" aria-hidden />
          </span>
          <h2 className="mt-4 text-body-medium text-foreground">
            {status === "pending"
              ? "No payments waiting for review"
              : `No ${status === "all" ? "" : `${status} `}payment requests`}
          </h2>
          <p className="mt-1 max-w-md text-caption leading-5 text-muted-foreground">
            There are no {status === "all" ? "" : `${status} `}payments for{" "}
            {label.toLowerCase()}. Try another period or choose{" "}
            <button
              type="button"
              onClick={showAllTime}
              className="font-medium text-primary hover:underline"
            >
              all time
            </button>
            .
          </p>
        </section>
      )}

      <PlanPaymentReviewDialog
        payment={reviewTarget}
        isReviewing={reviewMutation.isPending}
        onOpenChange={(open) => {
          if (!open && !reviewMutation.isPending) setReviewTarget(null)
        }}
        onReview={(decision) => {
          void handleReview(decision)
        }}
      />
    </div>
  )
}
