import { http } from "@/lib/http"

import type { CatalogServiceSource } from "../data/new-invoice-data"

export interface CreateInvoiceLineInput {
  serviceId?: string
  name: string
  description: string
  qty: number
  unitPrice: number
}

export interface CreateInvoiceInput {
  customerName: string
  phoneNumber: string
  address: string
  jobReference: string
  issuedAt: string
  lines: CreateInvoiceLineInput[]
  discountMode: "amount" | "percent"
  discountValue: number
  paymentAmount: number
  paymentMethod: "cash" | "card" | "bank-transfer" | "easypaisa" | "jazzcash"
}

export interface CreatedInvoice {
  id: string
  number: string
}

export async function fetchNextInvoiceNumber(): Promise<string> {
  const payload = await http.get<{ number: string }>("/invoices/next-number")

  return payload.number
}

/** Active catalog rows for the picker and quick-add chips. */
export async function fetchInvoiceCatalog(): Promise<CatalogServiceSource[]> {
  const payload = await http.get<{ items: CatalogServiceSource[] }>(
    "/services",
    {
      query: {
        group: "all",
        status: "active",
        page: 1,
        pageSize: 100,
      },
    },
  )

  return payload.items.filter((item) => item.isActive)
}

export async function createInvoiceRequest(
  input: CreateInvoiceInput,
): Promise<CreatedInvoice> {
  const payload = await http.post<{ invoice: CreatedInvoice }>(
    "/invoices",
    input,
  )

  return payload.invoice
}
