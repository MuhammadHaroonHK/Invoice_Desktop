import { cn } from "@/lib/utils"

export interface SegmentedTabItem<Value extends string> {
  value: Value
  label: string
  /** Optional count shown after the label, e.g. "Services 6". */
  count?: number
}

interface SegmentedTabsProps<Value extends string> {
  items: ReadonlyArray<SegmentedTabItem<Value>>
  value: Value
  onChange: (value: Value) => void
  ariaLabel: string
  className?: string
}

/**
 * Figma segmented control: a #e2e8f0 track, 4px inset and white active pill.
 * The track stays on one line and is horizontally scrollable when the host
 * cannot fit every tab.
 */
export function SegmentedTabs<Value extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  className,
}: SegmentedTabsProps<Value>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex h-10 max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-[10px] bg-border p-1",
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value

        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[7px] px-3.5 text-body-medium whitespace-nowrap transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              active
                ? "bg-card text-foreground shadow-[0_1px_2px_rgba(15,23,41,0.06)]"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
            {item.count !== undefined ? (
              <span className="text-caption text-subtle-foreground">
                {item.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
