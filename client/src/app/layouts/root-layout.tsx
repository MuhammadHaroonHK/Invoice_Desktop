import { Outlet, ScrollRestoration } from "react-router-dom"

import { SupportLauncher } from "@/features/support"
import { isDesktopRuntime } from "@/lib/desktop"

/**
 * Application chrome: skip link, page outlet and scroll restoration.
 * Global header/footer land here once the Figma shell is available.
 */
export function RootLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
      >
        Skip to main content
      </a>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      {isDesktopRuntime() ? null : <SupportLauncher />}
      <ScrollRestoration />
    </div>
  )
}
