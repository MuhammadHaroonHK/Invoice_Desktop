import type { ReactNode } from "react"

/**
 * Shared width and spacing for every settings surface.
 * Keeps shop and platform settings aligned without repeating the container.
 */
export function SettingsPageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-settings flex-col gap-5 px-4 pt-5 pb-8 sm:px-6 lg:px-8 lg:pt-7">
      {children}
    </div>
  )
}
