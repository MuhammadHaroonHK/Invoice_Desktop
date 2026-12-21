import { TablePagination } from "@/components/ui/table-pagination"

interface InvoiceHistoryPaginationProps {
  page: number
  totalPages: number
  totalItems: number
  pageSize: number
  onPageChange: (page: number) => void
}

/**
 * Invoice-history flavour of the shared table pagination: same 32px controls,
 * result range and "sorted by newest" hint.
 */
export function InvoiceHistoryPagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: InvoiceHistoryPaginationProps) {
  return (
    <TablePagination
      page={page}
      totalPages={totalPages}
      totalItems={totalItems}
      pageSize={pageSize}
      onPageChange={onPageChange}
      itemLabel="invoice"
      ariaLabel="Invoice history pagination"
      summarySuffix="· sorted by newest"
    />
  )
}
