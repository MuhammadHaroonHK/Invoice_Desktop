import { useId, useState } from "react"

import { formatCurrency } from "@/lib/format/currency"
import { cn } from "@/lib/utils"

export interface ReportChartPoint {
  key: string
  /** Compact x-axis label, e.g. "5" or "Jun". */
  label: string
  /** Tooltip heading, e.g. "Monday, 5 October 2026". */
  fullLabel: string
  invoiced: number
  received: number
  outstanding: number
  invoiceCount: number
  paymentCount: number
  highlight?: boolean
}

interface ReportChartProps {
  title: string
  subtitle: string
  points: ReportChartPoint[]
  mode: "daily" | "monthly"
}

function niceStep(value: number) {
  if (value <= 0) return 1

  const exponent = Math.floor(Math.log10(value))
  const fraction = value / 10 ** exponent
  const steps = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
  const nice = steps.find((candidate) => fraction <= candidate) ?? 10

  return nice * 10 ** exponent
}

function formatAxis(value: number, compact: boolean) {
  if (!compact) return String(value)
  if (value === 0) return "0k"

  if (value >= 1_000_000) {
    const millions = value / 1_000_000
    return `${Number.isInteger(millions) ? millions : millions.toFixed(1)}M`
  }

  if (value >= 1_000) {
    const thousands = value / 1_000
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}k`
  }

  return String(value)
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        aria-hidden
        className={cn("size-2.5 shrink-0 rounded-[3px]", className)}
      />
      <span className="text-caption-medium text-muted-foreground">{label}</span>
    </span>
  )
}

/**
 * Grouped bar chart for invoiced amounts and payments received. Bars are plain
 * flex items so the plot scales with its container without an SVG viewBox
 * distortion. Every column is a button: hovering or focusing it reveals the
 * exact figures for that day/month.
 */
export function ReportChart({
  title,
  subtitle,
  points,
  mode,
}: ReportChartProps) {
  const titleId = useId()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const rawMax = points.reduce(
    (max, point) => Math.max(max, point.invoiced, point.received),
    0,
  )
  const step = niceStep(rawMax > 0 ? (rawMax * 1.05) / 3 : 1_000)
  const max = step * 3
  const ticks = [3, 2, 1, 0].map((index) => ({
    value: step * index,
    top: `${(1 - index / 3) * 100}%`,
  }))

  const barWidth = mode === "daily" ? "w-[36%] max-w-3" : "w-[22%] max-w-5"

  return (
    <section
      aria-labelledby={titleId}
      className="surface-card p-5 sm:px-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
        <div className="min-w-0 sm:flex-1">
          <h2 id={titleId} className="text-h3 text-foreground">
            {title}
          </h2>
          <p className="text-caption text-muted-foreground">{subtitle}</p>
        </div>

        <div className="flex items-center gap-5">
          <Legend className="bg-primary" label="Invoiced" />
          <Legend className="bg-success" label="Received" />
        </div>
      </div>

      <div className="mt-3 flex gap-0">
        <div
          aria-hidden
          className="relative h-[204px] w-9 shrink-0"
        >
          {ticks.map((tick) => (
            <span
              key={tick.value}
              className="absolute right-2 -translate-y-1/2 text-caption tabular-nums text-subtle-foreground"
              style={{ top: tick.top }}
            >
              {formatAxis(tick.value, max >= 1_000)}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div
            role="group"
            aria-label={`${title}. Hover or focus a column for exact figures.`}
            className="relative h-[204px]"
          >
            {ticks.map((tick) => (
              <span
                key={tick.top}
                aria-hidden
                className={cn(
                  "absolute inset-x-0 h-px",
                  tick.value === 0 ? "bg-border-strong" : "bg-border",
                )}
                style={{ top: tick.top }}
              />
            ))}

            <div className="absolute inset-0 flex items-end">
              {points.map((point, index) => {
                const invoicedHeight =
                  max > 0 ? (point.invoiced / max) * 100 : 0
                const receivedHeight =
                  max > 0 ? (point.received / max) * 100 : 0
                const active = activeIndex === index
                const align =
                  index <= 1
                    ? "left-0"
                    : index >= points.length - 2
                      ? "right-0"
                      : "left-1/2 -translate-x-1/2"

                return (
                  <button
                    key={point.key}
                    type="button"
                    aria-label={`${point.fullLabel}. Invoiced ${formatCurrency(
                      point.invoiced,
                    )}, received ${formatCurrency(
                      point.received,
                    )}, outstanding ${formatCurrency(point.outstanding)}.`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onFocus={() => setActiveIndex(index)}
                    onBlur={() => setActiveIndex(null)}
                    onClick={() => setActiveIndex(index)}
                    className={cn(
                      "relative flex h-full min-w-0 flex-1 items-end justify-center gap-[2px] rounded-sm transition-colors",
                      "hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "rounded-t-[3px] bg-primary transition-[height] duration-300 ease-out",
                        barWidth,
                      )}
                      style={{ height: `${invoicedHeight}%` }}
                    />
                    <span
                      aria-hidden
                      className={cn(
                        "rounded-t-[3px] bg-success transition-[height] duration-300 ease-out",
                        barWidth,
                      )}
                      style={{ height: `${receivedHeight}%` }}
                    />

                    {active ? (
                      <span
                        role="tooltip"
                        className={cn(
                          "pointer-events-none absolute z-20 w-44 rounded-lg bg-foreground p-3 text-left shadow-lg",
                          align,
                        )}
                        style={{
                          bottom: `calc(${Math.max(
                            invoicedHeight,
                            receivedHeight,
                          )}% + 8px)`,
                        }}
                      >
                        <span className="block text-caption-medium text-background/80">
                          {point.fullLabel}
                        </span>

                        <span className="mt-1.5 flex items-center justify-between gap-3">
                          <span className="flex items-center gap-1.5 text-caption text-background/70">
                            <span
                              aria-hidden
                              className="size-1.5 rounded-[2px] bg-primary"
                            />
                            Invoiced
                          </span>
                          <span className="text-caption-medium tabular-nums text-background">
                            {formatCurrency(point.invoiced)}
                          </span>
                        </span>

                        <span className="mt-0.5 flex items-center justify-between gap-3">
                          <span className="flex items-center gap-1.5 text-caption text-background/70">
                            <span
                              aria-hidden
                              className="size-1.5 rounded-[2px] bg-success"
                            />
                            Received
                          </span>
                          <span className="text-caption-medium tabular-nums text-background">
                            {formatCurrency(point.received)}
                          </span>
                        </span>

                        <span className="mt-0.5 flex items-center justify-between gap-3">
                          <span className="text-caption text-background/70">
                            Outstanding
                          </span>
                          <span className="text-caption-medium tabular-nums text-background">
                            {formatCurrency(point.outstanding)}
                          </span>
                        </span>

                        <span className="mt-1.5 flex items-center justify-between gap-3 border-t border-background/15 pt-1.5">
                          <span className="text-caption text-background/70">
                            {point.invoiceCount}{" "}
                            {point.invoiceCount === 1 ? "invoice" : "invoices"}
                          </span>
                          <span className="text-caption text-background/70">
                            {point.paymentCount}{" "}
                            {point.paymentCount === 1 ? "payment" : "payments"}
                          </span>
                        </span>
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-2 flex" aria-hidden>
            {points.map((point, index) => {
              const dayNumber = Number(point.label)
              const showLabel =
                mode === "monthly" ||
                dayNumber === 1 ||
                dayNumber % 5 === 0 ||
                index === points.length - 1
              const middleOfMonth =
                mode === "daily" &&
                index !== 0 &&
                index !== points.length - 1

              return (
                <span
                  key={point.key}
                  className={cn(
                    "min-w-0 flex-1 text-center text-caption text-subtle-foreground",
                    point.highlight && "text-primary",
                    !showLabel && "invisible",
                    middleOfMonth && "max-sm:invisible",
                  )}
                >
                  {point.label}
                </span>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
