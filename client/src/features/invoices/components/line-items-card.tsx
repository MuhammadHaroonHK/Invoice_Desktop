import { Plus } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/lib/format/currency"
import { cn } from "@/lib/utils"

import {
  buildQuickAddOptions,
  type CatalogItem,
  type NewCatalogItemDraft,
  type QuickAddOption,
} from "../data/new-invoice-data"
import type {
  InvoiceLine,
  InvoiceTotals,
} from "../model/invoice"
import {
  InvoiceLineCard,
  InvoiceLineRow,
} from "./invoice-line-row"
import { ServicePicker } from "./service-picker"

interface LineItemsCardProps {
  lines: InvoiceLine[]
  totals: InvoiceTotals
  catalogItems: CatalogItem[]
  catalogLoading: boolean
  catalogError: boolean
  onAddCatalogItem: (item: CatalogItem) => void
  onCreateCatalogItem: (draft: NewCatalogItemDraft) => Promise<void>
  onAddCustomLine: () => string
  onLineChange: (lineId: string, patch: Partial<InvoiceLine>) => void
  onRemoveLine: (lineId: string) => void
}

const quickAddTones: Record<QuickAddOption["tone"], string> = {
  primary: "bg-primary-subtle text-primary hover:bg-brand-100",
  warning: "bg-warning-surface text-warning hover:opacity-80",
  success: "bg-success-surface text-success hover:opacity-80",
  neutral: "bg-neutral-surface text-neutral hover:opacity-80",
  outline:
    "border border-border-strong bg-card text-muted-foreground hover:bg-muted",
}

const tableGrid =
  "grid grid-cols-[24px_minmax(0,1fr)_76px_120px_100px_20px] items-center gap-4 px-6 xl:grid-cols-[20px_minmax(0,1fr)_60px_100px_90px_18px] xl:gap-3 3xl:grid-cols-[24px_minmax(0,1fr)_76px_120px_100px_20px] 3xl:gap-4"

/**
 * Figma "Services & items" card: catalog combobox, quick-add presets, editable
 * line table, and the live footer subtotal.
 */
export function LineItemsCard({
  lines,
  totals,
  catalogItems,
  catalogLoading,
  catalogError,
  onAddCatalogItem,
  onCreateCatalogItem,
  onAddCustomLine,
  onLineChange,
  onRemoveLine,
}: LineItemsCardProps) {
  const [focusLineId, setFocusLineId] = useState<string | null>(null)
  const invalidCount = totals.invalidLineNumbers.length
  const missingDescriptionCount = lines.filter(
    (line) => line.description.trim().length === 0,
  ).length
  const quickAddOptions = buildQuickAddOptions(catalogItems)

  return (
    <section
      aria-labelledby="line-items-title"
      className="surface-card"
    >
      <div className="flex flex-wrap items-center gap-3 px-5 pt-[18px] pb-3.5 sm:px-6">
        <div className="min-w-0 flex-1 basis-48">
          <h2 id="line-items-title" className="text-h2 text-foreground">
            Services &amp; items
          </h2>
          <p className="mt-0.5 text-caption text-muted-foreground">
            Pick from the service list or add a custom line
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          leftIcon={Plus}
          onClick={() => setFocusLineId(onAddCustomLine())}
          className="shrink-0"
        >
          Custom line
        </Button>
      </div>

      <div className="px-4 pb-4 sm:px-6">
        <ServicePicker
          items={catalogItems}
          isLoading={catalogLoading}
          isError={catalogError}
          onSelect={onAddCatalogItem}
          onCreate={onCreateCatalogItem}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4 pb-4 sm:px-6">
        <span className="text-caption-medium text-muted-foreground">
          Quick add:
        </span>

        {quickAddOptions.map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => onAddCatalogItem(option.item)}
            className={cn(
              "rounded-full px-3 py-1.5 text-caption-medium whitespace-nowrap transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              quickAddTones[option.tone],
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {lines.length === 0 ? (
        <div className="border-t border-border px-6 py-10 text-center">
          <p className="text-body text-muted-foreground">
            No lines yet. Search the catalog or add a custom line.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden md:block">
            <div
              role="table"
              aria-label="Invoice lines"
            >
              <div role="rowgroup">
                <div
                  role="row"
                  className={cn(
                    "h-10 border-y border-border bg-muted py-0",
                    tableGrid,
                  )}
                >
                  <div role="columnheader" className="text-caption-medium text-muted-foreground">
                    #
                  </div>
                  <div role="columnheader" className="text-caption-medium text-muted-foreground">
                    Description
                  </div>
                  <div role="columnheader" className="text-caption-medium text-muted-foreground">
                    Qty
                  </div>
                  <div role="columnheader" className="text-caption-medium text-muted-foreground">
                    Unit price (Rs)
                  </div>
                  <div role="columnheader" className="text-right text-caption-medium text-muted-foreground">
                    Line total
                  </div>
                  <div role="columnheader">
                    <span className="sr-only">Actions</span>
                  </div>
                </div>
              </div>

              <div role="rowgroup">
                {lines.map((line, index) => (
                  <InvoiceLineRow
                    key={line.id}
                    line={line}
                    index={index}
                    autoFocus={line.id === focusLineId}
                    onChange={onLineChange}
                    onRemove={onRemoveLine}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-border md:hidden">
            {lines.map((line, index) => (
              <InvoiceLineCard
                key={line.id}
                line={line}
                index={index}
                autoFocus={line.id === focusLineId}
                onChange={onLineChange}
                onRemove={onRemoveLine}
              />
            ))}
          </div>
        </>
      )}

      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-b-card border-t border-border bg-muted/40 px-4 py-3 sm:px-6">
        <p className="text-caption text-muted-foreground">
          {totals.lineCount} {totals.lineCount === 1 ? "line" : "lines"}
          {" · "}
          {invalidCount > 0
            ? `${invalidCount} ${invalidCount === 1 ? "needs" : "need"} attention`
            : missingDescriptionCount > 0
              ? `${missingDescriptionCount} ${
                  missingDescriptionCount === 1 ? "needs" : "need"
                } a description`
              : "all lines valid"}
        </p>

        <p className="text-body-medium text-foreground">
          Subtotal <span className="ml-2">{formatCurrency(totals.subtotal)}</span>
        </p>
      </div>
    </section>
  )
}
