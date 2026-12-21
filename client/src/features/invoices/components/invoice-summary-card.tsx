import {
  AlertCircle,
  Info,
} from "lucide-react"

import { useBranding } from "@/features/branding"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SelectField } from "@/components/ui/select-field"
import { formatCurrency } from "@/lib/format/currency"
import { cn } from "@/lib/utils"

import { paymentMethods } from "../data/new-invoice-data"
import type {
  DiscountMode,
  InvoiceDraft,
  InvoiceTotals,
} from "../model/invoice"

interface InvoiceSummaryCardProps {
  draft: InvoiceDraft
  totals: InvoiceTotals
  isIssuing?: boolean
  onDiscountModeChange: (mode: DiscountMode) => void
  onDiscountValueChange: (value: number) => void
  onPaymentAmountChange: (value: number) => void
  onPaymentMethodChange: (value: string) => void
  onIssue: () => void
  onSaveDraft: () => void
  onPreview: () => void
}

function parseInteger(value: string) {
  const digits = value.replace(/[^\d]/g, "")
  const parsed = Number(digits)

  return Number.isFinite(parsed) ? parsed : 0
}

function describeInvalidLines(invalidLineNumbers: number[]) {
  if (invalidLineNumbers.length === 1) {
    return `Line ${invalidLineNumbers[0]}`
  }

  if (invalidLineNumbers.length === 2) {
    return `Lines ${invalidLineNumbers[0]} and ${invalidLineNumbers[1]}`
  }

  return `Lines ${invalidLineNumbers.slice(0, -1).join(", ")} and ${
    invalidLineNumbers.at(-1)
  }`
}

function DiscountEditor({
  mode,
  value,
  onModeChange,
  onValueChange,
}: {
  mode: DiscountMode
  value: number
  onModeChange: (mode: DiscountMode) => void
  onValueChange: (value: number) => void
}) {
  return (
    <div className="flex h-9 shrink-0 items-center gap-2">
      <div
        role="group"
        aria-label="Discount type"
        className="inline-flex h-6 w-[63px] items-center rounded-md border border-border bg-card p-0.5"
      >
        <button
          type="button"
          onClick={() => onModeChange("amount")}
          aria-pressed={mode === "amount"}
          className={cn(
            "flex h-5 flex-1 items-center justify-center rounded-sm text-caption-medium transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
            mode === "amount"
              ? "bg-primary-subtle text-primary"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Rs
        </button>

        <button
          type="button"
          onClick={() => onModeChange("percent")}
          aria-pressed={mode === "percent"}
          className={cn(
            "flex h-5 flex-1 items-center justify-center rounded-sm text-caption-medium transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
            mode === "percent"
              ? "bg-primary-subtle text-primary"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          %
        </button>
      </div>

      <input
        value={String(value)}
        onChange={(event) => onValueChange(parseInteger(event.target.value))}
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label={
          mode === "percent" ? "Discount percentage" : "Discount amount"
        }
        className="h-9 w-20 rounded-md border border-border-strong bg-card px-2.5 text-body text-foreground focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring/30"
      />
    </div>
  )
}

/**
 * Figma "Invoice summary" panel. It shows the live subtotal, discount and
 * grand total, collects an optional payment, and owns the issue/save actions.
 */
export function InvoiceSummaryCard({
  draft,
  totals,
  isIssuing = false,
  onDiscountModeChange,
  onDiscountValueChange,
  onPaymentAmountChange,
  onPaymentMethodChange,
  onIssue,
  onSaveDraft,
  onPreview,
}: InvoiceSummaryCardProps) {
  const { branding } = useBranding()
  const validLineLabel = `${totals.validLineCount} valid ${
    totals.validLineCount === 1 ? "line" : "lines"
  }`

  const singleInvalidLine = totals.invalidLineNumbers.length === 1
  const invalidLineSubject = describeInvalidLines(totals.invalidLineNumbers)
  const remaining = Math.max(0, totals.grandTotal - draft.paymentAmount)
  const hasPayment = draft.paymentAmount > 0
  const fullySettled = draft.paymentAmount >= totals.grandTotal
  const noBalance = totals.grandTotal === 0

  return (
    <section
      aria-labelledby="invoice-summary-title"
      className="surface-card px-5 py-5 sm:px-6"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="invoice-summary-title" className="text-h2 text-foreground">
          Invoice summary
        </h2>
        <span className="truncate text-caption text-muted-foreground">
          {branding.name}
        </span>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-3">
        <span className="text-body text-muted-foreground">
          Subtotal ({validLineLabel})
        </span>
        <span className="text-body-medium whitespace-nowrap text-foreground">
          {formatCurrency(totals.subtotal)}
        </span>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-3">
        <span className="text-body text-muted-foreground">Discount</span>
        <DiscountEditor
          mode={draft.discountMode}
          value={draft.discountValue}
          onModeChange={onDiscountModeChange}
          onValueChange={onDiscountValueChange}
        />
      </div>

      <div className="mt-3.5 flex min-h-5 items-center justify-end">
        <span className="text-body text-muted-foreground">
          − {formatCurrency(totals.discountAmount)}
        </span>
      </div>

      <div className="mt-3.5 h-px w-full bg-border" aria-hidden />

      <div className="mt-3.5 flex items-baseline justify-between gap-3">
        <span className="text-h2 text-foreground">Grand total</span>
        <span
          className="text-h1 font-bold whitespace-nowrap text-foreground"
          aria-live="polite"
        >
          {formatCurrency(totals.grandTotal)}
        </span>
      </div>

      <div className="mt-3.5 flex items-center gap-1">
        <Info className="size-3.5 shrink-0 text-subtle-foreground" aria-hidden />
        <p className="text-caption text-subtle-foreground">
          Totals are calculated automatically (no tax applied).
        </p>
      </div>

      <div className="mt-3.5 h-px w-full bg-border" aria-hidden />

      <h3 className="mt-3.5 text-h3 text-foreground">
        Payment received now (optional)
      </h3>

      <div className="mt-3.5 grid grid-cols-2 gap-3">
        <Input
          label="Amount (Rs)"
          value={String(draft.paymentAmount)}
          onChange={(event) =>
            onPaymentAmountChange(
              Math.min(parseInteger(event.target.value), totals.grandTotal),
            )
          }
          inputMode="numeric"
          pattern="[0-9]*"
          max={totals.grandTotal}
          aria-label="Payment amount received now"
          aria-describedby="payment-status"
        />

        <SelectField
          label="Method"
          value={draft.paymentMethod}
          onChange={(event) => onPaymentMethodChange(event.target.value)}
          options={paymentMethods}
        />
      </div>

      <div
        id="payment-status"
        aria-live="polite"
        className={cn(
          "mt-2.5 rounded-control border px-3 py-2.5",
          fullySettled
            ? "border-success/20 bg-success-surface"
            : "border-border bg-muted/50",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <span
            className={cn(
              "text-caption",
              fullySettled ? "text-success" : "text-muted-foreground",
            )}
          >
            {noBalance
              ? "No balance due"
              : fullySettled
                ? "Paid in full"
                : "Remaining balance"}
          </span>
          <span
            className={cn(
              "text-body-medium whitespace-nowrap",
              fullySettled ? "text-success" : "text-foreground",
            )}
          >
            {formatCurrency(remaining)}
          </span>
        </div>
        <p
          className={cn(
            "mt-1 text-caption",
            fullySettled ? "text-success" : "text-muted-foreground",
          )}
        >
          {noBalance
            ? "The grand total is fully discounted."
            : fullySettled
              ? `Full amount received now (${formatCurrency(draft.paymentAmount)}).`
              : hasPayment
                ? `${formatCurrency(draft.paymentAmount)} received now; ${formatCurrency(remaining)} still due.`
                : `No payment recorded now; ${formatCurrency(remaining)} due after issuing.`}
        </p>
      </div>

      {totals.hasInvalidLines ? (
        <div
          role="alert"
          className="mt-3.5 flex min-h-[52px] items-start gap-2 rounded-control border border-warning/20 bg-warning-surface px-3 py-2"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-warning"
            aria-hidden
          />
          <p className="text-caption text-warning">
            {`${invalidLineSubject} ${singleInvalidLine ? "has" : "have"} ${
              singleInvalidLine ? "an invalid quantity" : "invalid quantities"
            }. Fix ${singleInvalidLine ? "it" : "them"} before issuing the invoice.`}
          </p>
        </div>
      ) : null}

      <Button
        type="button"
        className="mt-3.5 w-full"
        loading={isIssuing}
        onClick={onIssue}
      >
        Issue Invoice
      </Button>

      <div className="mt-3.5 flex gap-3">
        <Button
          type="button"
          variant="secondary"
          className="min-w-0 flex-1 px-2"
          disabled={isIssuing}
          onClick={onSaveDraft}
        >
          Save draft
        </Button>

        <Button
          type="button"
          variant="secondary"
          className="min-w-0 flex-1 px-2"
          disabled={isIssuing}
          onClick={onPreview}
        >
          Preview PDF
        </Button>
      </div>
    </section>
  )
}
