import type { NavItemKey } from "@/config/navigation"

/**
 * Route-level metadata consumed by `AppShellLayout`. Keeping this on the route
 * lets feature pages stay focused on content and avoids feature → app imports.
 */
export interface AppShellHandle {
  activeItem: NavItemKey
  title: string
  subtitle?: string | ((firstName: string) => string)
  searchPlaceholder?: string
  hideSearch?: boolean
}
