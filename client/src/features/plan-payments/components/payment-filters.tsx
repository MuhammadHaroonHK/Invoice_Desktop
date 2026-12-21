import { Calendar, RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DateField } from "@/components/ui/date-field"

interface PaymentFiltersProps {
  from: string
  to: string
  onFromChange: (value: string) => void
  onToChange: (value: string) => void
  onReset: () => void
}

/**
 * Date-range controls for the payments screen. The From/To fields cover both
 * quick audits and exact ranges, and every field opens the calendar on click.
 */
export function PaymentFilters({
  from,
  to,
  onFromChange,
  onToChange,
  onReset,
}: PaymentFiltersProps) {
  return (
    <section
      aria-label="Payment date range"
      className="surface-card p-4 sm:p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[180px_180px_auto] lg:items-end">
        <DateField
          id="payment-range-from"
          label="From"
          value={from}
          max={to || undefined}
          startAdornment={<Calendar className="size-4" aria-hidden />}
          onChange={onFromChange}
        />
        <DateField
          id="payment-range-to"
          label="To"
          value={to}
          min={from || undefined}
          startAdornment={<Calendar className="size-4" aria-hidden />}
          onChange={onToChange}
        />
        <Button
          type="button"
          variant="secondary"
          className="w-full sm:col-span-2 lg:col-span-1 lg:w-auto"
          onClick={onReset}
        >
          <RotateCcw aria-hidden />
          Reset range
        </Button>
      </div>
    </section>
  )
}
