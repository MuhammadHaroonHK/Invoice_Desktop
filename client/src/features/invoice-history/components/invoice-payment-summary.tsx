import { CheckCircle2, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/lib/format/currency"
import { cn } from "@/lib/utils"

import type { InvoiceDetail } from "../model/invoice-history"

interface InvoicePaymentSummaryProps {
  invoice: InvoiceDetail
  canRecordPayment: boolean
  onRecordPayment: () => void
}

/**
 * Payment summary card from the Figma detail page: grand total, paid amount,
 * collection progress, balance and the admin-only record action.
 */
export function InvoicePaymentSummary({
  invoice,
  canRecordPayment,
  onRecordPayment,
}: InvoicePaymentSummaryProps) {
  const paymentCount = invoice.payments.length
  const progress =
    invoice.grandTotal > 0
      ? Math.min(
          100,
          Math.max(0, Math.round((invoice.paidAmount / invoice.grandTotal) * 100)),
        )
      : 100
  const balance = invoice.balance

  return (
    <section
      aria-labelledby="payment-summary-title"
      className="flex flex-col gap-3 surface-card p-5 px-6"
    >
      <h2 id="payment-summary-title" className="text-h3 text-foreground">
        Payment summary
      </h2>

      <div className="flex items-center justify-between gap-2">
        <span className="text-body text-muted-foreground">Grand total</span>
        <span className="text-body-medium whitespace-nowrap text-foreground">
          {formatCurrency(invoice.grandTotal)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-body text-muted-foreground">
          Paid
          {paymentCount > 0
            ? ` (${paymentCount} ${paymentCount === 1 ? "payment" : "payments"})`
            : ""}
        </span>
        <span className="text-body-medium whitespace-nowrap text-success">
          {formatCurrency(invoice.paidAmount)}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Payment collected"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full",
            balance === null ? "bg-neutral" : "bg-success",
          )}
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex min-h-[26px] items-center justify-between gap-2">
        <span className="text-body-medium text-foreground">Balance due</span>
        <span
          className={cn(
            "text-h2 whitespace-nowrap",
            balance === null
              ? "text-muted-foreground"
              : balance > 0
                ? "text-danger"
                : "text-success",
          )}
        >
          {balance === null ? "—" : formatCurrency(balance)}
        </span>
      </div>

      {canRecordPayment ? (
        <Button
          type="button"
          className="w-full"
          leftIcon={Plus}
          onClick={onRecordPayment}
        >
          Record Payment
        </Button>
      ) : null}

      {!canRecordPayment && balance !== null && balance > 0 ? (
        <p className="rounded-control bg-muted px-3 py-2 text-caption text-muted-foreground">
          An administrator can record payments against this invoice.
        </p>
      ) : null}

      {!canRecordPayment && balance === 0 ? (
        <div className="flex h-10 items-center justify-center gap-2 rounded-control bg-success-surface text-body-medium text-success">
          <CheckCircle2 className="size-4" aria-hidden />
          Paid in full
        </div>
      ) : null}

      {!canRecordPayment && balance === null ? (
        <div className="flex h-10 items-center justify-center rounded-control bg-muted text-body-medium text-muted-foreground">
          Invoice cancelled
        </div>
      ) : null}
    </section>
  )
}
