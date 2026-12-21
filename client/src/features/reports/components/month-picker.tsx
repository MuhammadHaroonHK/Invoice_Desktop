import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { useState } from "react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

import { formatMonthLong, monthKeyOf, parseMonthKey } from "../model/report"

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

interface MonthPickerProps {
  value: string
  onChange: (value: string) => void
  /** Latest selectable month. Defaults to the current month. */
  maxMonth?: string
}

/**
 * Figma month chip: a 168×40 outlined control with a calendar icon and a
 * chevron. Clicking it opens a year/month grid; future months are disabled.
 */
export function MonthPicker({
  value,
  onChange,
  maxMonth = monthKeyOf(),
}: MonthPickerProps) {
  const [open, setOpen] = useState(false)
  const selected = parseMonthKey(value) ?? new Date()
  const max = parseMonthKey(maxMonth) ?? new Date()
  const [viewYear, setViewYear] = useState(selected.getFullYear())

  const maxYear = max.getFullYear()
  const currentMonth = monthKeyOf()

  function handleOpenChange(next: boolean) {
    if (next) setViewYear(selected.getFullYear())
    setOpen(next)
  }

  function handleSelect(monthIndex: number) {
    const key = `${viewYear}-${String(monthIndex + 1).padStart(2, "0")}`
    if (key > maxMonth) return

    onChange(key)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Report month: ${formatMonthLong(value)}`}
          className={cn(
            "flex h-10 w-auto min-w-[168px] shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-control border border-border-strong bg-card px-3 text-left transition-colors",
            "hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            "data-[state=open]:border-ring",
          )}
        >
          <span className="flex items-center gap-2">
            <CalendarDays
              className="size-4 shrink-0 text-subtle-foreground"
              strokeWidth={2.2}
              aria-hidden
            />
            <span className="text-body-medium text-foreground">
              {formatMonthLong(value)}
            </span>
          </span>
          <ChevronDown
            className="size-4 shrink-0 text-subtle-foreground"
            strokeWidth={2.2}
            aria-hidden
          />
        </button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[288px]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label="Previous year"
            onClick={() => setViewYear((year) => year - 1)}
            className="flex size-8 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>

          <p className="text-body-medium text-foreground" aria-live="polite">
            {viewYear}
          </p>

          <button
            type="button"
            aria-label="Next year"
            disabled={viewYear >= maxYear}
            onClick={() => setViewYear((year) => year + 1)}
            className="flex size-8 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1">
          {MONTHS.map((label, index) => {
            const key = `${viewYear}-${String(index + 1).padStart(2, "0")}`
            const isSelected = key === value
            const isCurrent = key === currentMonth
            const disabled = key > maxMonth

            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                aria-current={isCurrent ? "date" : undefined}
                onClick={() => handleSelect(index)}
                className={cn(
                  "relative flex h-9 items-center justify-center rounded-control text-body-medium transition-colors",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  isSelected
                    ? "bg-primary text-primary-foreground hover:bg-brand-700"
                    : "text-foreground hover:bg-muted",
                  disabled && "pointer-events-none text-subtle-foreground opacity-40",
                )}
              >
                {label}
                {isCurrent && !isSelected ? (
                  <span
                    aria-hidden
                    className="absolute bottom-1.5 size-1 rounded-full bg-primary"
                  />
                ) : null}
              </button>
            )
          })}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
          <button
            type="button"
            onClick={() => {
              onChange(currentMonth)
              setOpen(false)
            }}
            className="text-caption-medium text-primary transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            This month
          </button>
          <span className="text-caption text-subtle-foreground">
            {formatMonthLong(value)}
          </span>
        </div>
      </PopoverContent>
    </Popover>
  )
}
