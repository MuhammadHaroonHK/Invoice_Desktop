import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  createInvoiceRequest,
  fetchNextInvoiceNumber,
  type CreateInvoiceInput,
  type CreatedInvoice,
} from "../api/invoices.api"

export const invoiceBuilderKeys = {
  nextNumber: ["invoices", "next-number"] as const,
}

export function useNextInvoiceNumber() {
  return useQuery({
    queryKey: invoiceBuilderKeys.nextNumber,
    queryFn: fetchNextInvoiceNumber,
    staleTime: 0,
  })
}

export function useCreateInvoice() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateInvoiceInput): Promise<CreatedInvoice> =>
      createInvoiceRequest(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["invoices"] })
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}
