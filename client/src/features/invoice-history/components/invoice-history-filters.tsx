import { Calendar } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DateField } from "@/components/ui/date-field"
import { SearchInput } from "@/components/ui/search-input"
import { SelectField } from "@/components/ui/select-field"

import type {
  InvoiceHistoryFilters,
  InvoiceStatusFilter,
} from "../model/invoice-history"

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "paid", label: "Paid" },
  { value: "partially-paid", label: "Partially Paid" },
  { value: "unpaid", label: "Unpaid" },
  { value: "cancelled", label: "Cancelled" },
]

interface InvoiceHistoryFiltersProps {
  filters: InvoiceHistoryFilters
  onFieldChange: (
    field: "search" | "from" | "to" | "status",
    value: string,
  ) => void
  onApply: () => void
  onReset: () => void
}

/**
 * Figma filter card: search, issue-date range, payment status and actions in a
 * single row at 1440px. The fields wrap to two columns on tablets and one
 * column on phones without changing the table below.
 */
export function InvoiceHistoryFilters({
  filters,
  onFieldChange,
  onApply,
  onReset,
}: InvoiceHistoryFiltersProps) {
  return (
    <form
      aria-label="Invoice filters"
      onSubmit={(event) => {
        event.preventDefault()
        onApply()
      }}
      className="grid grid-cols-1 items-end gap-4 surface-card px-5 py-4 sm:grid-cols-2 sm:px-6 md:grid-cols-4 xl:grid-cols-[minmax(240px,1fr)_130px_130px_130px_auto_auto] xl:gap-3 3xl:grid-cols-[minmax(220px,1fr)_166px_166px_166px_96px_96px]"
    >
      <div className="flex w-full flex-col gap-1.5 sm:col-span-2 md:col-span-2 xl:col-span-1">
        <label
          htmlFor="invoice-history-search"
          className="text-caption-medium text-muted-foreground"
        >
          Search
        </label>
        <SearchInput
          id="invoice-history-search"
          value={filters.search}
          onChange={(event) => onFieldChange("search", event.target.value)}
          placeholder="Invoice # or customer name…"
          containerClassName="bg-card shadow-[inset_0_0_0_1px_var(--color-border-strong)] focus-within:ring-0 focus-within:shadow-[inset_0_0_0_2px_var(--color-primary)]"
        />
      </div>

      <DateField
        id="invoice-history-from"
        label="From"
        value={filters.from}
        max={filters.to || undefined}
        startAdornment={<Calendar className="size-4" aria-hidden />}
        onChange={(value) => onFieldChange("from", value)}
      />

      <DateField
        id="invoice-history-to"
        label="To"
        value={filters.to}
        min={filters.from || undefined}
        startAdornment={<Calendar className="size-4" aria-hidden />}
        onChange={(value) => onFieldChange("to", value)}
      />

      <SelectField
        label="Payment status"
        value={filters.status}
        onChange={(event) =>
          onFieldChange("status", event.target.value as InvoiceStatusFilter)
        }
        options={statusOptions}
      />

      <div className="flex gap-3 sm:col-span-1 md:col-span-3 md:justify-end xl:contents">
        <Button
          type="button"
          variant="secondary"
          onClick={onReset}
          className="flex-1 px-3 md:flex-none"
        >
          Reset
        </Button>
        <Button type="submit" className="flex-1 px-3 md:flex-none">
          Apply filters
        </Button>
      </div>
    </form>
  )
}
