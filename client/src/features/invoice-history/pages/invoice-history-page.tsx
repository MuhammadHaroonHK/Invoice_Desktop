import { useDeferredValue, useEffect, useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { invoiceDetailPath } from "@/config/routes"
import { useBranding } from "@/features/branding"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { getErrorMessage } from "@/lib/http"

import { InvoiceHistoryFilters } from "../components/invoice-history-filters"
import { InvoiceHistoryPagination } from "../components/invoice-history-pagination"
import { InvoiceHistoryTable } from "../components/invoice-history-table"
import { InvoiceStatusTabs } from "../components/invoice-status-tabs"
import {
  useDownloadInvoicePdf,
  useInvoiceHistory,
} from "../hooks/use-invoice-history"
import {
  buildDefaultInvoiceHistoryFilters,
  INVOICE_HISTORY_PAGE_SIZE,
  type InvoiceHistoryFilters as InvoiceHistoryFiltersState,
  type InvoiceHistoryRow,
  type InvoiceStatusFilter,
} from "../model/invoice-history"

/**
 * Figma node 6:832 — invoice history.
 *
 * Filters, status counts, totals and pagination come from `/api/invoices`.
 * The shell owns the top-bar search; its `?q=` value is combined with the card
 * filters. Opening an invoice navigates to its own detail route so deep links,
 * browser history and PDF/payment actions all have a stable address.
 */
export function InvoiceHistoryPage() {
  const { branding } = useBranding()
  useDocumentTitle(`Invoice History — ${branding.name}`)

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const globalSearch = useDeferredValue(searchParams.get("q") ?? "")
  const legacyInvoice = searchParams.get("invoice")

  // Keep bookmarks made before invoice details became their own page working.
  useEffect(() => {
    if (!legacyInvoice) return

    navigate(invoiceDetailPath(legacyInvoice), { replace: true })
  }, [legacyInvoice, navigate])

  const defaultFilters = useMemo(
    () => buildDefaultInvoiceHistoryFilters(),
    [],
  )

  const [draftFilters, setDraftFilters] =
    useState<InvoiceHistoryFiltersState>(defaultFilters)
  const [appliedFilters, setAppliedFilters] =
    useState<InvoiceHistoryFiltersState>(defaultFilters)
  const [page, setPage] = useState(1)

  // A top-bar search can change while the user is deep in the pages; always
  // return to the first result page when the global query changes.
  useEffect(() => {
    setPage(1)
  }, [globalSearch])

  const query = useInvoiceHistory({
    q:
      [appliedFilters.search.trim(), globalSearch.trim()]
        .filter(Boolean)
        .join(" ") || undefined,
    status: appliedFilters.status,
    from: appliedFilters.from || undefined,
    to: appliedFilters.to || undefined,
    page,
    pageSize: INVOICE_HISTORY_PAGE_SIZE,
  })

  const pdfMutation = useDownloadInvoicePdf()
  const data = query.data
  const counts = data?.counts ?? {
    all: 0,
    paid: 0,
    "partially-paid": 0,
    unpaid: 0,
    cancelled: 0,
  }
  const summary = data?.summary ?? {
    invoiced: 0,
    received: 0,
    outstanding: 0,
  }

  function handleFieldChange(
    field: "search" | "from" | "to" | "status",
    value: string,
  ) {
    setDraftFilters((current) => ({ ...current, [field]: value }))
  }

  function handleApply() {
    setAppliedFilters(draftFilters)
    setPage(1)
  }

  function handleReset() {
    setDraftFilters(defaultFilters)
    setAppliedFilters(defaultFilters)
    setPage(1)
  }

  function handleStatusChange(status: InvoiceStatusFilter) {
    setDraftFilters((current) => ({ ...current, status }))
    setAppliedFilters((current) => ({ ...current, status }))
    setPage(1)
  }

  function handleViewInvoice(invoice: InvoiceHistoryRow) {
    navigate(invoiceDetailPath(invoice.number))
  }

  async function handleDownloadInvoice(invoice: InvoiceHistoryRow) {
    try {
      await pdfMutation.mutateAsync(invoice.number)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-5 pb-8 sm:px-6 lg:px-8 lg:pt-6">
      <InvoiceHistoryFilters
        filters={draftFilters}
        onFieldChange={handleFieldChange}
        onApply={handleApply}
        onReset={handleReset}
      />

      <InvoiceStatusTabs
        selected={appliedFilters.status}
        counts={counts}
        summary={summary}
        onChange={handleStatusChange}
      />

      <InvoiceHistoryTable
        rows={data?.items ?? []}
        isLoading={query.isPending}
        isFetching={query.isFetching}
        errorMessage={query.error ? getErrorMessage(query.error) : undefined}
        onRetry={() => {
          void query.refetch()
        }}
        onViewInvoice={handleViewInvoice}
        onDownloadInvoice={(invoice) => {
          void handleDownloadInvoice(invoice)
        }}
        footer={
          data && data.total > 0 && !query.error ? (
            <InvoiceHistoryPagination
              page={data.page}
              totalPages={data.totalPages}
              totalItems={data.total}
              pageSize={data.pageSize}
              onPageChange={setPage}
            />
          ) : undefined
        }
      />
    </div>
  )
}
