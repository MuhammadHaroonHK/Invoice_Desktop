import { useQuery } from "@tanstack/react-query"

import { fetchInvoiceCatalog } from "../api/invoices.api"

export function useInvoiceCatalog() {
  return useQuery({
    queryKey: ["services", "invoice-catalog"],
    queryFn: fetchInvoiceCatalog,
    staleTime: 60_000,
  })
}
