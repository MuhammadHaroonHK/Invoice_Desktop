import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export interface KpiCardProps {
  label: string
  value: ReactNode
  note?: string
  icon?: LucideIcon
  className?: string
}

/**
 * Figma KPI Card: 20px padding, 12px radius, 1px border, label 12/16 Medium,
 * value 28/36 Bold, note 12/16 Regular muted.
 */
export function KpiCard({
  label,
  value,
  note,
  icon: Icon,
  className,
}: KpiCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 surface-card p-5",
        className,
      )}
    >
      <div className="flex items-center gap-1.5">
        {Icon ? (
          <Icon
            className="size-4 shrink-0 text-subtle-foreground"
            aria-hidden
          />
        ) : null}
        <p className="text-caption-medium text-muted-foreground">{label}</p>
      </div>

      <p className="text-display text-foreground">{value}</p>

      {note ? <p className="text-caption text-subtle-foreground">{note}</p> : null}
    </div>
  )
}
