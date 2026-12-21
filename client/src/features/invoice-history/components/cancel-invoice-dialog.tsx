import { AlertTriangle } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatCurrency } from "@/lib/format/currency"
import { getErrorMessage } from "@/lib/http"

import { useCancelInvoice } from "../hooks/use-invoice-history"
import type { InvoiceDetail } from "../model/invoice-history"

interface CancelInvoiceDialogProps {
  invoice: InvoiceDetail | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Cancellation is irreversible and admin-only. The dialog keeps the invoice in
 * history, records who cancelled it, and stops any further payments.
 */
export function CancelInvoiceDialog({
  invoice,
  open,
  onOpenChange,
}: CancelInvoiceDialogProps) {
  const cancelMutation = useCancelInvoice()

  async function handleCancel() {
    if (!invoice) return

    try {
      await cancelMutation.mutateAsync(invoice.number)
      toast.success("Invoice cancelled", {
        description: `${invoice.number} is now marked as cancelled.`,
      })
      onOpenChange(false)
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not cancel the invoice. Please try again."),
      )
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && cancelMutation.isPending) return
        onOpenChange(nextOpen)
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-[440px] rounded-2xl border border-border bg-card p-6 shadow-[0_24px_48px_rgba(15,23,41,0.2)] ring-0"
      >
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-danger-surface text-danger">
            <AlertTriangle className="size-5" aria-hidden />
          </span>

          <div className="min-w-0">
            <DialogTitle className="text-h2 text-foreground">
              Cancel this invoice?
            </DialogTitle>
            <DialogDescription className="mt-1 text-body text-muted-foreground">
              {invoice
                ? `${invoice.number} for ${invoice.customer} · ${formatCurrency(invoice.grandTotal)}`
                : "This invoice will be marked as cancelled."}
            </DialogDescription>
          </div>
        </div>

        <p className="mt-4 rounded-control bg-muted px-3.5 py-3 text-caption text-muted-foreground">
          The invoice stays in history for your records, but it can no longer
          accept payments. This action cannot be undone.
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={cancelMutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Keep invoice
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={cancelMutation.isPending}
            onClick={() => {
              void handleCancel()
            }}
          >
            Yes, cancel invoice
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
