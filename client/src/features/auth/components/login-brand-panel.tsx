import { Check } from "lucide-react"

import { AppLogo } from "@/components/shared/app-logo"

const benefits = [
  "Automatic totals and discounts",
  "Full and partial payment tracking",
  "Daily & monthly billing summaries",
]

interface LoginBrandPanelProps {
  brandName: string
  logoUrl: string | null
  subtitle: string
}

/**
 * Figma login brand panel: 620px dark slate surface on a 1440px frame,
 * 64/56 padding, 492px copy column, footer pinned to the bottom.
 */
export function LoginBrandPanel({
  brandName,
  logoUrl,
  subtitle,
}: LoginBrandPanelProps) {
  return (
    <aside className="hidden shrink-0 flex-col justify-between gap-6 overflow-y-auto bg-sidebar px-10 py-10 lg:flex lg:w-[45%] xl:w-[620px] xl:px-16 xl:py-14">
      <AppLogo
        size="lg"
        name={brandName}
        logoUrl={logoUrl}
        subtitle={subtitle}
      />

      <div className="max-w-[492px]">
        <h2 className="text-display text-sidebar-strong">
          Fast, accurate billing for your{" "}
          <br className="hidden xl:inline" />
          printer repair shop.
        </h2>
        <p className="mt-6 text-body text-sidebar-foreground">
          Price services and spare parts, issue invoices, track payments and
          see what&apos;s still due — all in one place.
        </p>

        <ul className="mt-8 flex flex-col gap-3.5">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex items-center gap-3">
              <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-sidebar-active">
                <Check
                  className="size-3.5 text-sidebar-accent"
                  strokeWidth={2.8}
                  aria-hidden
                />
              </span>
              <span className="text-body-medium text-sidebar-strong">
                {benefit}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-caption text-sidebar-muted">
        © 2026 {brandName} · Billing v1.0
      </p>
    </aside>
  )
}
