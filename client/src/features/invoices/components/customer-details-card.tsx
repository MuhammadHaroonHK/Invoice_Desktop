import { ChevronDown } from "lucide-react"

import { DateField } from "@/components/ui/date-field"
import { Input } from "@/components/ui/input"
import { StatusBadge } from "@/components/ui/status-badge"

import type { InvoiceDraft } from "../model/invoice"

type CustomerField =
  | "customerName"
  | "phoneNumber"
  | "address"
  | "jobReference"
  | "invoiceDate"

interface CustomerDetailsCardProps {
  draft: InvoiceDraft
  onFieldChange: (field: CustomerField, value: string) => void
}

/**
 * Figma "Customer details" card. The invoice number is server-assigned, so it
 * is intentionally read-only; the date field keeps the native picker behind a
 * visually identical Figma field.
 */
export function CustomerDetailsCard({
  draft,
  onFieldChange,
}: CustomerDetailsCardProps) {
  return (
    <section
      aria-labelledby="customer-details-title"
      className="surface-card px-5 py-5 sm:px-6"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="customer-details-title" className="text-h2 text-foreground">
            Customer &amp; invoice details
          </h2>
          <p className="mt-0.5 text-caption text-muted-foreground">
            Fields marked * are required
          </p>
        </div>

        <StatusBadge status="draft" className="mt-2 shrink-0" />
      </div>

      <div className="mt-[18px] grid grid-cols-1 gap-x-4 gap-y-[18px] sm:grid-cols-2">
        <Input
          label="Customer name *"
          value={draft.customerName}
          onChange={(event) =>
            onFieldChange("customerName", event.target.value)
          }
          autoComplete="organization"
          placeholder="Customer or business name"
        />

        <Input
          label="Phone number *"
          value={draft.phoneNumber}
          onChange={(event) =>
            onFieldChange("phoneNumber", event.target.value)
          }
          type="tel"
          autoComplete="tel"
          placeholder="0300-0000000"
        />

        <Input
          label="Address / email"
          value={draft.address}
          onChange={(event) => onFieldChange("address", event.target.value)}
          autoComplete="street-address"
          placeholder="Address or email"
        />

        <Input
          label="Device / job reference"
          value={draft.jobReference}
          onChange={(event) =>
            onFieldChange("jobReference", event.target.value)
          }
          placeholder="Device, model or job number"
        />

        <Input
          label="Invoice number"
          value={draft.invoiceNumber}
          disabled
          readOnly
          tabIndex={-1}
          aria-label="Invoice number (auto-generated)"
        />

        <DateField
          label="Invoice date *"
          value={draft.invoiceDate}
          ariaLabel="Invoice date"
          endAdornment={<ChevronDown className="size-4" aria-hidden />}
          onChange={(value) => onFieldChange("invoiceDate", value)}
        />
      </div>
    </section>
  )
}
