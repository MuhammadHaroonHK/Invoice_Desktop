import { Printer } from "lucide-react"

import { cn } from "@/lib/utils"

export interface AppLogoProps {
  /** `on-dark` for the dark sidebar/brand panel, `default` for light surfaces. */
  tone?: "on-dark" | "default"
  /** `md` is the 38px sidebar lockup; `lg` is the 44px login lockup. */
  size?: "md" | "lg"
  showTagline?: boolean
  /** Platform or shop display name. */
  name?: string
  /** Uploaded Cloudinary logo. When absent, the printer mark is used. */
  logoUrl?: string | null
  /** Small line under the name. */
  subtitle?: string
  className?: string
}

const sizeStyles = {
  md: {
    tile: "size-[38px]",
    icon: "size-5",
    title: "text-h3",
  },
  lg: {
    tile: "size-11",
    icon: "size-6",
    title: "text-h2",
  },
} as const

/**
 * Figma logo lockup: blue tile + printer glyph + PrintFix / Repair Shop Billing.
 * Uploaded platform/shop logos replace the printer tile while keeping the same
 * 38/44px rhythm.
 */
export function AppLogo({
  tone = "on-dark",
  size = "md",
  showTagline = true,
  name = "PrintFix",
  logoUrl = null,
  subtitle = "Repair Shop Billing",
  className,
}: AppLogoProps) {
  const styles = sizeStyles[size]

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {logoUrl ? (
        <span
          className={cn(
            "flex shrink-0 items-center justify-center overflow-hidden rounded-tile bg-white ring-1 ring-border/60",
            styles.tile,
          )}
        >
          <img
            src={logoUrl}
            alt=""
            className="size-full object-contain p-1"
            loading="lazy"
          />
        </span>
      ) : (
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-tile bg-brand-600",
            styles.tile,
          )}
        >
          <Printer
            className={cn("text-sidebar-strong", styles.icon)}
            strokeWidth={2.4}
            aria-hidden
          />
        </span>
      )}

      <span className="flex min-w-0 flex-col">
        <span
          className={cn(
            "truncate",
            styles.title,
            tone === "on-dark" ? "text-sidebar-strong" : "text-foreground",
          )}
        >
          {name}
        </span>
        {showTagline ? (
          <span
            className={cn(
              "truncate text-caption",
              tone === "on-dark"
                ? "text-sidebar-muted"
                : "text-subtle-foreground",
            )}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </div>
  )
}
