import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import {
  cancelInvoiceRequest,
  downloadInvoicePdfRequest,
  fetchInvoiceDetail,
  fetchInvoiceHistory,
  recordPaymentRequest,
  type InvoiceHistoryQuery,
  type RecordPaymentInput,
} from "../api/invoice-history.api"

export const invoiceHistoryKeys = {
  all: ["invoices"] as const,
  list: (query: InvoiceHistoryQuery) =>
    [...invoiceHistoryKeys.all, "list", query] as const,
  detail: (idOrNumber: string) =>
    [...invoiceHistoryKeys.all, "detail", idOrNumber] as const,
}

function invalidateBilling(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: invoiceHistoryKeys.all })
  void queryClient.invalidateQueries({ queryKey: ["dashboard"] })
  void queryClient.invalidateQueries({ queryKey: ["reports"] })
}

export function useInvoiceHistory(query: InvoiceHistoryQuery) {
  return useQuery({
    queryKey: invoiceHistoryKeys.list(query),
    queryFn: () => fetchInvoiceHistory(query),
    placeholderData: keepPreviousData,
  })
}

export function useInvoiceDetail(idOrNumber: string | null) {
  return useQuery({
    queryKey: invoiceHistoryKeys.detail(idOrNumber ?? ""),
    queryFn: () => fetchInvoiceDetail(idOrNumber ?? ""),
    enabled: Boolean(idOrNumber),
  })
}

export function useRecordPayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: RecordPaymentInput) => recordPaymentRequest(input),
    onSuccess: (invoice, input) => {
      queryClient.setQueryData(
        invoiceHistoryKeys.detail(input.invoiceId),
        invoice,
      )
      invalidateBilling(queryClient)
    },
  })
}

export function useCancelInvoice() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (idOrNumber: string) => cancelInvoiceRequest(idOrNumber),
    onSuccess: (invoice) => {
      queryClient.setQueryData(
        invoiceHistoryKeys.detail(invoice.number),
        invoice,
      )
      invalidateBilling(queryClient)
    },
  })
}

export function useDownloadInvoicePdf() {
  return useMutation({
    mutationFn: (invoiceNumber: string) =>
      downloadInvoicePdfRequest(invoiceNumber),
  })
}
