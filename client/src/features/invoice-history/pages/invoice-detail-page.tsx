import { AlertCircle, ArrowLeft, Plus } from "lucide-react"
import { useEffect, useState } from "react"
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { routes } from "@/config/routes"
import { useAuth } from "@/features/auth"
import { printCurrentView } from "@/lib/desktop"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { ApiError, getErrorMessage } from "@/lib/http"
import { cn } from "@/lib/utils"

import { CancelInvoiceDialog } from "../components/cancel-invoice-dialog"
import { InvoiceActivity } from "../components/invoice-activity"
import { InvoiceDocument } from "../components/invoice-document"
import { InvoicePaymentHistory } from "../components/invoice-payment-history"
import { InvoicePaymentSummary } from "../components/invoice-payment-summary"
import { RecordPaymentDialog } from "../components/record-payment-dialog"
import {
  useDownloadInvoicePdf,
  useInvoiceDetail,
} from "../hooks/use-invoice-history"

function InvoiceDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading invoice"
      className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start"
    >
      <div className="flex flex-col gap-7 surface-card p-5 sm:p-7 lg:p-[36px_40px] xl:min-h-[877px]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Skeleton className="size-11 rounded-tile" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-3 w-52" />
              <Skeleton className="h-3 w-40" />
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>

        <Skeleton className="h-px w-full rounded-none" />

        <div className="grid gap-6 sm:grid-cols-3">
          <div className="space-y-2.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="space-y-2.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="space-y-2.5">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
        </div>

        <div className="overflow-hidden rounded-tile border border-border">
          <Skeleton className="h-10 w-full rounded-none" />
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 last:border-b-0"
            >
              <div className="flex flex-1 items-center gap-4">
                <Skeleton className="size-4" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-52 max-w-full" />
                  <Skeleton className="h-3 w-40 max-w-full" />
                </div>
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>

        <div className="ml-auto w-full max-w-[300px] space-y-3">
          <div className="flex justify-between">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="flex justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="h-px w-full rounded-none" />
          <div className="flex justify-between">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 w-24" />
          </div>
          <div className="flex justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="h-[42px] w-full rounded-control" />
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <Skeleton className="h-[238px] rounded-card border border-border" />
        <Skeleton className="h-[241px] rounded-card border border-border" />
        <Skeleton className="h-[220px] rounded-card border border-border" />
      </div>
    </div>
  )
}

interface InvoiceDetailErrorProps {
  invoiceNumber: string
  error: unknown
  onRetry: () => void
}

function InvoiceDetailError({
  invoiceNumber,
  error,
  onRetry,
}: InvoiceDetailErrorProps) {
  const notFound = error instanceof ApiError && error.status === 404

  return (
    <section
      role="alert"
      className="mx-auto flex w-full max-w-xl flex-col items-center surface-card px-6 py-12 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-danger-surface text-danger">
        <AlertCircle className="size-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-h2 text-foreground">
        {notFound ? "Invoice not found" : "Could not load this invoice"}
      </h1>
      <p className="mt-2 max-w-md text-body text-muted-foreground">
        {notFound
          ? `There is no invoice matching ${invoiceNumber}. It may have been removed or the link may be wrong.`
          : getErrorMessage(error, "Something went wrong. Please try again.")}
      </p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="secondary"
          onClick={onRetry}
          disabled={notFound}
        >
          Try again
        </Button>
        <Button asChild>
          <Link to={routes.invoiceHistory}>Back to invoice history</Link>
        </Button>
      </div>
    </section>
  )
}

/**
 * Full invoice page: printable document on the left, collection status,
 * append-only payment ledger and audit activity on the right. Invoice History
 * opens this route and the Record Payment action is a modal over the page.
 */
export function InvoiceDetailPage() {
  const { invoiceNumber: rawInvoiceNumber } = useParams()
  const invoiceNumber = rawInvoiceNumber?.trim() ?? ""
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const globalSearch = searchParams.get("q")?.trim() ?? ""

  const { user } = useAuth()
  const canManage = user?.role === "admin"

  const detailQuery = useInvoiceDetail(invoiceNumber || null)
  const downloadPdf = useDownloadInvoicePdf()
  const invoice = detailQuery.data ?? null

  const [paymentOpen, setPaymentOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)

  useDocumentTitle(
    invoice ? `${invoice.number} — PrintFix` : "Invoice — PrintFix",
  )

  // The top-bar search belongs to Invoice History. Typing it here takes the
  // user back to the filtered list instead of leaving a dead input on-screen.
  useEffect(() => {
    if (!globalSearch) return

    navigate(
      `${routes.invoiceHistory}?q=${encodeURIComponent(globalSearch)}`,
      { replace: true },
    )
  }, [globalSearch, navigate])

  useEffect(() => {
    setPaymentOpen(false)
    setCancelOpen(false)
  }, [invoiceNumber])

  const canRecordPayment = Boolean(
    canManage &&
      invoice &&
      invoice.status !== "cancelled" &&
      invoice.balance !== null &&
      invoice.balance > 0,
  )
  const canCancel = Boolean(
    canManage &&
      invoice &&
      invoice.status !== "cancelled" &&
      invoice.paidAmount === 0,
  )

  async function handleDownloadPdf() {
    if (!invoice) return

    try {
      await downloadPdf.mutateAsync(invoice.number)
    } catch (error) {
      toast.error(getErrorMessage(error, "Something went wrong. Please try again."))
    }
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-5 pb-8 sm:px-6 lg:px-8 lg:pt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link
          to={routes.invoiceHistory}
          className="inline-flex items-center gap-2 self-start text-body-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-[18px]" aria-hidden />
          Back to invoice history
        </Link>

        <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex sm:flex-wrap sm:items-center sm:gap-3">
          <Button
            type="button"
            variant="ghost"
            className="w-full sm:w-[130px]"
            loading={downloadPdf.isPending}
            disabled={!invoice}
            onClick={() => {
              void handleDownloadPdf()
            }}
          >
            Download PDF
          </Button>

          <Button
            type="button"
            variant="secondary"
            className="w-full sm:w-[66px]"
            disabled={!invoice}
            onClick={printCurrentView}
          >
            Print
          </Button>

          {canCancel ? (
            <Button
              type="button"
              variant="secondary"
              className="w-full sm:w-[132px]"
              onClick={() => setCancelOpen(true)}
            >
              Cancel invoice
            </Button>
          ) : null}

          {canRecordPayment ? (
            <Button
              type="button"
              className={cn(
                "w-full sm:w-[166px]",
                !canCancel && "col-span-2 sm:col-span-1",
              )}
              leftIcon={Plus}
              onClick={() => setPaymentOpen(true)}
            >
              Record Payment
            </Button>
          ) : null}
        </div>
      </div>

      {detailQuery.isPending ? <InvoiceDetailSkeleton /> : null}

      {detailQuery.isError ? (
        <InvoiceDetailError
          invoiceNumber={invoiceNumber}
          error={detailQuery.error}
          onRetry={() => {
            void detailQuery.refetch()
          }}
        />
      ) : null}

      {!detailQuery.isPending && !detailQuery.isError && !invoice ? (
        <InvoiceDetailError
          invoiceNumber={invoiceNumber || "this address"}
          error={new ApiError("Invoice not found.", 404)}
          onRetry={() => {
            void detailQuery.refetch()
          }}
        />
      ) : null}

      {invoice ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
          <InvoiceDocument invoice={invoice} />

          <div className="flex flex-col gap-5">
            <InvoicePaymentSummary
              invoice={invoice}
              canRecordPayment={canRecordPayment}
              onRecordPayment={() => setPaymentOpen(true)}
            />
            <InvoicePaymentHistory invoice={invoice} />
            <InvoiceActivity invoice={invoice} />
          </div>
        </div>
      ) : null}

      <RecordPaymentDialog
        invoice={invoice}
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
      />
      <CancelInvoiceDialog
        invoice={invoice}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
      />
    </div>
  )
}
