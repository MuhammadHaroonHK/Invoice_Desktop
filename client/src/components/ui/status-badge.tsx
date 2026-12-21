import { cn } from "@/lib/utils"

type InvoiceStatus =
  | "paid"
  | "partially-paid"
  | "unpaid"
  | "cancelled"
  | "active"
  | "inactive"
  | "draft"

interface StatusStyle {
  label: string
  badge: string
  dot: string
}

const statusStyles: Record<InvoiceStatus, StatusStyle> = {
  paid: {
    label: "Paid",
    badge: "bg-success-surface text-success",
    dot: "bg-success",
  },
  "partially-paid": {
    label: "Partially Paid",
    badge: "bg-warning-surface text-warning",
    dot: "bg-warning",
  },
  unpaid: {
    label: "Unpaid",
    badge: "bg-danger-surface text-danger",
    dot: "bg-danger",
  },
  cancelled: {
    label: "Cancelled",
    badge: "bg-neutral-surface text-neutral",
    dot: "bg-neutral",
  },
  active: {
    label: "Active",
    badge: "bg-success-surface text-success",
    dot: "bg-success",
  },
  inactive: {
    label: "Inactive",
    badge: "bg-neutral-surface text-neutral",
    dot: "bg-neutral",
  },
  draft: {
    label: "Draft",
    badge: "bg-primary-subtle text-primary",
    dot: "bg-primary",
  },
}

interface StatusBadgeProps {
  status: InvoiceStatus
  /** Overrides the default label without changing the colour mapping. */
  label?: string
  /** Hide the 6px status dot. */
  hideDot?: boolean
  className?: string
}

/**
 * Status pill used across invoices, customers and services.
 * Figma: 12/16 Medium, 10px horizontal / 3px vertical padding, 999px radius.
 */
export function StatusBadge({
  status,
  label,
  hideDot = false,
  className,
}: StatusBadgeProps) {
  const style = statusStyles[status]

  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-caption-medium whitespace-nowrap",
        style.badge,
        className,
      )}
    >
      {hideDot ? null : (
        <span
          aria-hidden
          className={cn("size-1.5 shrink-0 rounded-full", style.dot)}
        />
      )}
      {label ?? style.label}
    </span>
  )
}

