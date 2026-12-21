import { Trash2 } from "lucide-react"
import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { currencyNumberFormatter, formatCurrency } from "@/lib/format/currency"
import { cn } from "@/lib/utils"

import {
  getLineTotal,
  isLineValid,
  type InvoiceLine,
} from "../model/invoice"

interface InvoiceLineRowProps {
  line: InvoiceLine
  index: number
  /** Focus the description when a custom line is first added. */
  autoFocus?: boolean
  onChange: (lineId: string, patch: Partial<InvoiceLine>) => void
  onRemove: (lineId: string) => void
}

function parseInteger(value: string) {
  const digits = value.replace(/[^\d]/g, "")
  const parsed = Number(digits)

  return Number.isFinite(parsed) ? parsed : 0
}

const rowGrid =
  "grid grid-cols-[24px_minmax(0,1fr)_76px_120px_100px_20px] items-center gap-4 px-6 xl:grid-cols-[20px_minmax(0,1fr)_60px_100px_90px_18px] xl:gap-3 3xl:grid-cols-[24px_minmax(0,1fr)_76px_120px_100px_20px] 3xl:gap-4"

function LineDescription({
  line,
  index,
  autoFocus,
  onChange,
}: Omit<InvoiceLineRowProps, "onRemove">) {
  const descriptionRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!autoFocus) return

    const input = descriptionRef.current

    // The same line renders in both the desktop table and the mobile card.
    // Only focus the copy that is actually visible.
    if (input && input.offsetParent !== null) input.focus()
  }, [autoFocus])

  return (
    <div className="min-w-0">
      <input
        ref={descriptionRef}
        value={line.description}
        onChange={(event) =>
          onChange(line.id, { description: event.target.value })
        }
        placeholder={
          line.kind === "custom"
            ? "e.g. On-site setup or custom part"
            : "Description"
        }
        aria-label={`Description for line ${index + 1}`}
        className="block h-5 w-full min-w-0 rounded-sm bg-transparent text-body-medium text-foreground placeholder:text-subtle-foreground focus-visible:bg-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
      />

      {line.kind === "custom" ? (
        <span className="mt-[3px] flex w-fit max-w-full rounded-sm bg-primary-subtle px-1.5">
          <input
            value={line.detail}
            onChange={(event) =>
              onChange(line.id, { detail: event.target.value })
            }
            size={Math.max(line.detail.length, 13)}
            placeholder="Optional note"
            aria-label={`Line note for line ${index + 1}`}
            className="block h-4 min-w-0 max-w-full rounded-sm bg-transparent text-caption text-primary placeholder:text-primary/60 focus-visible:bg-card focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          />
        </span>
      ) : (
        <input
          value={line.detail}
          onChange={(event) =>
            onChange(line.id, { detail: event.target.value })
          }
          placeholder="Note"
          aria-label={`Line note for line ${index + 1}`}
          className="mt-[3px] block h-4 w-full min-w-0 rounded-sm bg-transparent text-caption text-muted-foreground placeholder:text-subtle-foreground focus-visible:bg-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
        />
      )}
    </div>
  )
}

function LineNumberFields({
  line,
  className,
  onLineChange,
}: {
  line: InvoiceLine
  className?: string
  onLineChange: (lineId: string, patch: Partial<InvoiceLine>) => void
}) {
  const invalid = !isLineValid(line)

  return (
    <div className={cn("grid grid-cols-2 gap-3", className)}>
      <Input
        label="Qty"
        value={String(line.qty)}
        onChange={(event) =>
          onLineChange(line.id, { qty: parseInteger(event.target.value) })
        }
        inputMode="numeric"
        pattern="[0-9]*"
        error={invalid ? `Min. ${line.minQty}` : undefined}
        className="gap-1"
        fieldClassName="h-9 rounded-md px-2.5"
        aria-label={`Quantity for ${line.description}`}
      />

      <Input
        label="Unit price (Rs)"
        value={currencyNumberFormatter.format(line.unitPrice)}
        onChange={(event) =>
          onLineChange(line.id, {
            unitPrice: parseInteger(event.target.value),
          })
        }
        inputMode="numeric"
        pattern="[0-9]*"
        className="gap-1"
        fieldClassName="h-9 rounded-md px-2.5"
        aria-label={`Unit price for ${line.description}`}
      />
    </div>
  )
}

function RemoveLineButton({
  line,
  onRemove,
  className,
}: {
  line: InvoiceLine
  onRemove: (lineId: string) => void
  className?: string
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={() => onRemove(line.id)}
      aria-label={`Remove ${line.description || "line"}`}
      className={cn(
        "size-[18px] rounded-sm p-0 text-subtle-foreground hover:bg-danger-surface hover:text-danger [&_svg]:size-[18px]",
        className,
      )}
    >
      <Trash2 />
    </Button>
  )
}

/** Six-column table row used from `md` up. */
export function InvoiceLineRow({
  line,
  index,
  autoFocus,
  onChange,
  onRemove,
}: InvoiceLineRowProps) {
  const invalid = !isLineValid(line)
  const lineTotal = getLineTotal(line)

  return (
    <div
      role="row"
      className={cn(
        "border-b border-border last:border-b-0",
        rowGrid,
        "py-2.5",
        invalid && "bg-danger-surface",
      )}
    >
      <span role="cell" className="text-body text-subtle-foreground">
        {index + 1}
      </span>

      <div role="cell" className="min-w-0">
        <LineDescription
          line={line}
          index={index}
          autoFocus={autoFocus}
          onChange={onChange}
        />
      </div>

      <div role="cell">
        <Input
          value={String(line.qty)}
          onChange={(event) =>
            onChange(line.id, { qty: parseInteger(event.target.value) })
          }
          inputMode="numeric"
          pattern="[0-9]*"
          error={invalid ? `Min. ${line.minQty}` : undefined}
          className="w-16 gap-1 xl:w-14 3xl:w-16"
          fieldClassName="h-9 rounded-md px-2.5"
          aria-label={`Quantity for line ${index + 1}`}
        />
      </div>

      <div role="cell">
        <Input
          value={currencyNumberFormatter.format(line.unitPrice)}
          onChange={(event) =>
            onChange(line.id, { unitPrice: parseInteger(event.target.value) })
          }
          inputMode="numeric"
          pattern="[0-9]*"
          className="w-[108px] gap-1 xl:w-[88px] 3xl:w-[108px]"
          fieldClassName="h-9 rounded-md px-2.5"
          aria-label={`Unit price for line ${index + 1}`}
        />
      </div>

      <div role="cell" className="text-right">
        <span
          className={cn(
            "text-body-medium whitespace-nowrap",
            lineTotal === null ? "text-subtle-foreground" : "text-foreground",
          )}
        >
          {lineTotal === null ? "—" : formatCurrency(lineTotal)}
        </span>
      </div>

      <div role="cell">
        <RemoveLineButton line={line} onRemove={onRemove} />
      </div>
    </div>
  )
}

/** Compact card used below `md` so the invoice table never scrolls sideways. */
export function InvoiceLineCard({
  line,
  index,
  autoFocus,
  onChange,
  onRemove,
}: InvoiceLineRowProps) {
  const invalid = !isLineValid(line)
  const lineTotal = getLineTotal(line)

  return (
    <div
      className={cn(
        "border-b border-border p-4 last:border-b-0",
        invalid && "bg-danger-surface",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 w-5 shrink-0 text-caption text-subtle-foreground">
          {index + 1}
        </span>

        <div className="min-w-0 flex-1">
          <LineDescription
            line={line}
            index={index}
            autoFocus={autoFocus}
            onChange={onChange}
          />
        </div>

        <RemoveLineButton line={line} onRemove={onRemove} />
      </div>

      <LineNumberFields
        line={line}
        onLineChange={onChange}
        className="mt-3 pl-8"
      />

      <div className="mt-2 flex items-center justify-between gap-3 pl-8">
        <span className="text-caption text-muted-foreground">Line total</span>
        <span
          className={cn(
            "text-body-medium",
            lineTotal === null ? "text-subtle-foreground" : "text-foreground",
          )}
        >
          {lineTotal === null ? "—" : formatCurrency(lineTotal)}
        </span>
      </div>
    </div>
  )
}
