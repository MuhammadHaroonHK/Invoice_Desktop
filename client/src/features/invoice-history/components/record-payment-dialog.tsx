import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  Smartphone,
  X,
  type LucideIcon,
} from "lucide-react"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { SelectField } from "@/components/ui/select-field"
import { StatusBadge } from "@/components/ui/status-badge"
import { formatCurrency } from "@/lib/format/currency"
import { getErrorMessage } from "@/lib/http"
import { cn } from "@/lib/utils"

import { useRecordPayment } from "../hooks/use-invoice-history"
import type {
  InvoiceDetail,
  PaymentMethod,
} from "../model/invoice-history"

type PaymentTile = "cash" | "bank-transfer" | "card" | "mobile-wallet"
type WalletProvider = Extract<PaymentMethod, "easypaisa" | "jazzcash">

const paymentTiles: ReadonlyArray<{
  value: PaymentTile
  label: string
  icon: LucideIcon
}> = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "bank-transfer", label: "Bank transfer", icon: Landmark },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "mobile-wallet", label: "Mobile wallet", icon: Smartphone },
]

const walletOptions = [
  { value: "easypaisa", label: "Easypaisa" },
  { value: "jazzcash", label: "JazzCash" },
] as const

interface RecordPaymentDialogProps {
  invoice: InvoiceDetail | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Figma record-payment modal. Amount shortcuts, method tiles and a reference
 * note feed the append-only payments API; the server recalculates the balance
 * and stamps the payment with the authenticated administrator.
 */
export function RecordPaymentDialog({
  invoice,
  open,
  onOpenChange,
}: RecordPaymentDialogProps) {
  const paymentMutation = useRecordPayment()
  const amountRef = useRef<HTMLInputElement>(null)

  const [amount, setAmount] = useState("")
  const [methodTile, setMethodTile] = useState<PaymentTile>("cash")
  const [walletProvider, setWalletProvider] =
    useState<WalletProvider>("easypaisa")
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)

  const invoiceNumber = invoice?.number ?? ""
  const balance = invoice?.balance ?? 0

  useEffect(() => {
    if (!open || !invoiceNumber) return

    setAmount(balance > 0 ? String(balance) : "")
    setMethodTile("cash")
    setWalletProvider("easypaisa")
    setNote("")
    setError(null)
  }, [open, invoiceNumber, balance])

  const parsedAmount = Number(amount)
  const hasAmount = amount.trim().length > 0 && Number.isFinite(parsedAmount)
  const remaining =
    hasAmount && parsedAmount > 0 ? balance - parsedAmount : balance
  const displayedRemaining = Math.max(0, remaining)
  const amountWithinBalance =
    hasAmount && parsedAmount > 0 && parsedAmount <= balance
  const previewRemaining = amountWithinBalance ? displayedRemaining : balance
  const previewStatus =
    amountWithinBalance && displayedRemaining === 0
      ? "paid"
      : amountWithinBalance
        ? "partially-paid"
        : (invoice?.status ?? "unpaid")
  const fullActive = hasAmount && parsedAmount === balance
  const customActive = !fullActive
  const method: PaymentMethod =
    methodTile === "mobile-wallet" ? walletProvider : methodTile

  function applyAmount(value: number) {
    setAmount(String(value))
    setError(null)
    window.requestAnimationFrame(() => amountRef.current?.focus())
  }

  function applyCustomAmount() {
    setAmount("")
    setError(null)
    window.requestAnimationFrame(() => amountRef.current?.focus())
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!invoice) return

    if (!Number.isInteger(parsedAmount) || parsedAmount < 1) {
      setError("Enter a whole amount greater than zero.")
      return
    }

    if (parsedAmount > balance) {
      setError("The payment cannot be greater than the balance due.")
      return
    }

    setError(null)

    try {
      await paymentMutation.mutateAsync({
        invoiceId: invoice.number,
        amount: parsedAmount,
        method,
        note: note.trim(),
      })

      toast.success("Payment recorded", {
        description: `${formatCurrency(parsedAmount)} applied to ${invoice.number}.`,
      })
      onOpenChange(false)
    } catch (submitError) {
      setError(
      getErrorMessage(
        submitError,
        "Could not record the payment. Please try again.",
      ),
    )
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && paymentMutation.isPending) return
        onOpenChange(nextOpen)
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] w-full flex-col gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 text-foreground shadow-[0_24px_48px_rgba(15,23,41,0.2)] ring-0 sm:max-w-[540px]"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          window.requestAnimationFrame(() => {
            amountRef.current?.focus()
            amountRef.current?.select()
          })
        }}
      >
        <div className="flex shrink-0 items-start gap-3 pt-6 pr-4 pb-[18px] pl-5 sm:pr-6 sm:pl-7">
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-h2 text-foreground">
              Record payment
            </DialogTitle>
            <DialogDescription className="mt-1 truncate text-body text-muted-foreground">
              {invoice
                ? `${invoice.number} · ${invoice.customer}`
                : "Loading invoice…"}
            </DialogDescription>
          </div>

          <DialogClose asChild>
            <button
              type="button"
              aria-label="Close record payment dialog"
              className="-mr-1 flex size-8 shrink-0 items-center justify-center rounded-md text-subtle-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            >
              <X className="size-5" aria-hidden />
            </button>
          </DialogClose>
        </div>

        <div className="grid shrink-0 grid-cols-3 gap-2 bg-muted px-4 py-3.5 sm:gap-3 sm:px-7">
          <div className="min-w-0">
            <p className="text-caption-medium text-muted-foreground">
              Grand total
            </p>
            <p className="text-h3 whitespace-nowrap text-foreground">
              {formatCurrency(invoice?.grandTotal ?? 0)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-caption-medium text-muted-foreground">
              Paid so far
            </p>
            <p className="text-h3 whitespace-nowrap text-success">
              {formatCurrency(invoice?.paidAmount ?? 0)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-caption-medium text-muted-foreground">
              Balance due
            </p>
            <p className="text-h3 whitespace-nowrap text-danger">
              {formatCurrency(balance)}
            </p>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-7 sm:py-[23px]">
          <form
            id="record-payment-form"
            onSubmit={(event) => {
              void handleSubmit(event)
            }}
            className="flex flex-col gap-4 sm:gap-[18px]"
          >
            <Input
              ref={amountRef}
              label="Amount"
              type="number"
              min={1}
              max={balance}
              step={1}
              inputMode="numeric"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value)
                setError(null)
              }}
              helperText={error ? undefined : `Max ${formatCurrency(balance)}`}
              error={error ?? undefined}
              disabled={paymentMutation.isPending}
            />

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-caption-medium text-muted-foreground">
                Quick fill:
              </span>
              <button
                type="button"
                onClick={() => applyAmount(balance)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-caption-medium transition-colors",
                  fullActive
                    ? "bg-primary-subtle text-primary"
                    : "bg-muted text-muted-foreground hover:bg-secondary",
                )}
              >
                Full balance
              </button>
              <button
                type="button"
                onClick={applyCustomAmount}
                className={cn(
                  "rounded-full px-2.5 py-1 text-caption-medium transition-colors",
                  customActive
                    ? "bg-primary-subtle text-primary"
                    : "bg-muted text-muted-foreground hover:bg-secondary",
                )}
              >
                Custom
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <p
                id="payment-method-label"
                className="text-caption-medium text-muted-foreground"
              >
                Payment method *
              </p>

              <div
                role="group"
                aria-labelledby="payment-method-label"
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
              >
                {paymentTiles.map((tile) => {
                  const Icon = tile.icon
                  const selected = methodTile === tile.value

                  return (
                    <button
                      key={tile.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setMethodTile(tile.value)}
                      className={cn(
                        "flex h-[70px] flex-col items-center justify-center gap-1.5 rounded-tile border px-2 py-3 text-caption-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        selected
                          ? "border-2 border-primary bg-primary-subtle text-primary"
                          : "border-border-strong bg-card text-foreground hover:bg-muted",
                      )}
                    >
                      <Icon className="size-5" aria-hidden />
                      <span>{tile.label}</span>
                    </button>
                  )
                })}
              </div>

              {methodTile === "mobile-wallet" ? (
                <SelectField
                  label="Wallet provider"
                  options={walletOptions}
                  value={walletProvider}
                  onChange={(event) =>
                    setWalletProvider(event.target.value as WalletProvider)
                  }
                  disabled={paymentMutation.isPending}
                />
              ) : null}
            </div>

            <Input
              label="Reference / note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={300}
              placeholder="e.g. Advance at drop-off or Ref: MCB-88213"
              disabled={paymentMutation.isPending}
            />

            <div
              aria-live="polite"
              className={cn(
                "flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-control px-3.5 py-3 sm:min-h-[46px] sm:flex-nowrap sm:py-0",
                amountWithinBalance ? "bg-success-surface" : "bg-muted",
              )}
            >
              <CheckCircle2
                className={cn(
                  "size-4 shrink-0",
                  amountWithinBalance ? "text-success" : "text-muted-foreground",
                )}
                aria-hidden
              />
              <p
                className={cn(
                  "min-w-0 flex-1 text-caption-medium",
                  amountWithinBalance ? "text-success" : "text-muted-foreground",
                )}
              >
                {amountWithinBalance ? "After this payment" : "Current"}: balance{" "}
                {formatCurrency(previewRemaining)}
              </p>
              <StatusBadge status={previewStatus} className="shrink-0" />
            </div>
          </form>
        </div>

        <div className="h-px shrink-0 bg-border" aria-hidden />

        <div className="flex shrink-0 justify-end gap-3 px-4 py-4 sm:px-7">
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Cancel
            </Button>
          </DialogClose>

          <Button
            type="submit"
            form="record-payment-form"
            loading={paymentMutation.isPending}
          >
            Record payment
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
