import type {
  ServiceCategory,
  ServiceFormValues,
  ServiceType,
} from "@/features/services/model/service"
import { toDateInputValue } from "@/lib/format/date"

import type { InvoiceDraft, InvoiceLine, InvoiceLineKind } from "../model/invoice"
import { createLineId } from "../model/invoice"

/** Minimal catalog shape the invoice builder consumes from `GET /services`. */
export interface CatalogServiceSource {
  id: string
  name: string
  category: "Service" | "Toner Refilling" | "Service Charges" | "New Item"
  type: "Service" | "Refill" | "Charge" | "Sale"
  unitPrice: number
  isActive: boolean
}

export interface CatalogItem {
  id: string
  serviceId: string
  description: string
  detail: string
  kind: InvoiceLineKind
  unitPrice: number
  minQty: number
}

export interface QuickAddOption {
  key: string
  label: string
  tone: "primary" | "warning" | "success" | "neutral" | "outline"
  item: CatalogItem
}

export const paymentMethods = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank-transfer", label: "Bank transfer" },
  { value: "easypaisa", label: "Easypaisa" },
  { value: "jazzcash", label: "JazzCash" },
]

function kindForCategory(
  category: CatalogServiceSource["category"],
): InvoiceLineKind {
  switch (category) {
    case "Toner Refilling":
      return "toner-refill"
    case "New Item":
      return "item"
    case "Service Charges":
      return "service-charge"
    default:
      return "service"
  }
}

function detailForService(service: CatalogServiceSource) {
  return service.category === service.type
    ? service.category
    : `${service.category} · ${service.type}`
}

/** Map an API catalog entry onto the invoice picker's view model. */
export function toCatalogItem(service: CatalogServiceSource): CatalogItem {
  return {
    id: service.id,
    serviceId: service.id,
    description: service.name,
    detail: detailForService(service),
    kind: kindForCategory(service.category),
    unitPrice: service.unitPrice,
    minQty: 1,
  }
}

/**
 * Figma quick-add chips follow the catalog: one shortcut per category, taken
 * from the first active catalog entry of that kind.
 */
export function buildQuickAddOptions(
  catalog: CatalogItem[],
): QuickAddOption[] {
  const definitions: Array<{
    key: string
    label: string
    tone: QuickAddOption["tone"]
    kind: InvoiceLineKind
  }> = [
    { key: "service", label: "+ Service", tone: "primary", kind: "service" },
    {
      key: "toner",
      label: "+ Toner refill",
      tone: "warning",
      kind: "toner-refill",
    },
    { key: "item", label: "+ New item (sale)", tone: "success", kind: "item" },
    {
      key: "charges",
      label: "+ Service charges",
      tone: "neutral",
      kind: "service-charge",
    },
  ]

  return definitions.flatMap((definition) => {
    const item = catalog.find((entry) => entry.kind === definition.kind)

    return item ? [{ ...definition, item }] : []
  })
}

export function buildInvoiceLine(item: CatalogItem): InvoiceLine {
  return {
    id: createLineId(),
    serviceId: item.serviceId,
    description: item.description,
    detail: item.detail,
    kind: item.kind,
    qty: 1,
    unitPrice: item.unitPrice,
    minQty: item.minQty,
  }
}

export function buildCustomLine(): InvoiceLine {
  return {
    id: createLineId(),
    serviceId: null,
    description: "",
    detail: "",
    kind: "custom",
    qty: 1,
    unitPrice: 0,
    minQty: 1,
  }
}

export interface NewCatalogItemDraft {
  name: string
  unitPrice: number
  kind: Exclude<InvoiceLineKind, "custom">
}

const catalogFieldsByKind: Record<
  NewCatalogItemDraft["kind"],
  { category: ServiceCategory; type: ServiceType }
> = {
  service: { category: "Service", type: "Service" },
  "toner-refill": { category: "Toner Refilling", type: "Refill" },
  item: { category: "New Item", type: "Sale" },
  "service-charge": { category: "Service Charges", type: "Charge" },
}

/**
 * A search-created line is also a real catalog entry. This maps the picker's
 * friendly line kind onto the service form the catalog API expects.
 */
export function toServiceFormValues(
  draft: NewCatalogItemDraft,
): ServiceFormValues {
  const fields = catalogFieldsByKind[draft.kind]

  return {
    name: draft.name.trim(),
    description: "",
    category: fields.category,
    type: fields.type,
    unitPrice: draft.unitPrice,
    isActive: true,
  }
}

/** Clean starting point: real invoice number and catalog are filled by the page. */
export function buildEmptyInvoiceDraft(anchor = new Date()): InvoiceDraft {
  return {
    customerName: "",
    phoneNumber: "",
    address: "",
    jobReference: "",
    invoiceNumber: "",
    invoiceDate: toDateInputValue(anchor),
    lines: [],
    discountMode: "amount",
    discountValue: 0,
    paymentAmount: 0,
    paymentMethod: "cash",
  }
}

const DRAFT_STORAGE_KEY = "printfix:invoice-draft.v1"

/**
 * Drafts are a per-device convenience; issued invoices remain the only
 * server-side record. The invoice number is always re-fetched from the API.
 */
export function loadSavedDraft(): InvoiceDraft | null {
  if (typeof window === "undefined") return null

  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw) as Partial<InvoiceDraft>
    if (!Array.isArray(parsed.lines)) return null

    return {
      ...buildEmptyInvoiceDraft(),
      ...parsed,
      invoiceNumber: "",
      lines: parsed.lines.filter(
        (line): line is InvoiceLine =>
          typeof line?.description === "string" &&
          typeof line?.qty === "number" &&
          typeof line?.unitPrice === "number",
      ),
    }
  } catch {
    return null
  }
}

export function saveDraftToStorage(draft: InvoiceDraft) {
  if (typeof window === "undefined") return

  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // Storage can be full or blocked; saving a draft is best-effort.
  }
}

export function clearSavedDraft() {
  if (typeof window === "undefined") return

  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // Ignore blocked storage.
  }
}
