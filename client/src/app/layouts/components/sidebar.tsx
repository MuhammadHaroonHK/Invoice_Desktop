import { LogOut } from "lucide-react"

import { AppLogo } from "@/components/shared/app-logo"
import { UserAvatar } from "@/components/ui/user-avatar"
import {
  mainNav,
  type NavItem,
  type NavItemKey,
  type NavSection,
} from "@/config/navigation"
import { cn } from "@/lib/utils"

export interface SidebarUser {
  name: string
  role: string
  initials: string
}

export interface SidebarBrand {
  name: string
  logoUrl: string | null
  subtitle: string
}

export interface SidebarProps {
  /** Key of the active navigation item. */
  activeItem?: NavItemKey
  /** Flat navigation, used when `sections` is not provided. */
  items?: NavItem[]
  /** Grouped navigation, e.g. Menu + Management for platform admins. */
  sections?: NavSection[]
  /** Platform or shop identity shown in the logo lockup. */
  brand?: SidebarBrand
  user?: SidebarUser
  /** Unread counts keyed by navigation item. */
  badges?: Partial<Record<NavItemKey, number>>
  /** Called on nav click. Providing it lets the host handle routing. */
  onNavigate?: (item: NavItem) => void
  onLogout?: () => void
  className?: string
}

const defaultUser: SidebarUser = {
  name: "Ali Shah",
  role: "Administrator",
  initials: "AS",
}

const defaultBrand: SidebarBrand = {
  name: "PrintFix",
  logoUrl: null,
  subtitle: "Repair Shop Billing",
}

/**
 * Figma Sidebar: 248px, #0f172a surface, 16px gutters, 42px nav rows,
 * active row #1e293b with a #60a5fa icon, user card pinned to the bottom.
 * The host layout decides when to show it vs. the mobile drawer.
 */
export function Sidebar({
  activeItem = "dashboard",
  items = mainNav,
  sections,
  brand = defaultBrand,
  user = defaultUser,
  badges,
  onNavigate,
  onLogout,
  className,
}: SidebarProps) {
  const renderedSections: NavSection[] = sections ?? [
    { label: "Menu", items },
  ]

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 w-[248px] shrink-0 flex-col gap-1 overflow-y-auto bg-sidebar px-4 pt-6 pb-5",
        className,
      )}
    >
      <AppLogo
        className="shrink-0 pb-7 pl-2"
        name={brand.name}
        logoUrl={brand.logoUrl}
        subtitle={brand.subtitle}
      />

      <div className="flex flex-col gap-5">
        {renderedSections.map((section) => (
          <div key={section.label}>
            <p className="px-3 pb-2 text-overline text-sidebar-muted uppercase">
              {section.label}
            </p>

            <nav
              aria-label={`${section.label} navigation`}
              className="flex flex-col gap-1"
            >
              {section.items.map((item) => {
                const isActive = item.key === activeItem
                const badge = badges?.[item.key] ?? 0
                const Icon = item.icon

                return (
                  <a
                    key={item.key}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={
                      onNavigate
                        ? (event) => {
                            event.preventDefault()
                            onNavigate(item)
                          }
                        : undefined
                    }
                    className={cn(
                      "group flex h-[42px] shrink-0 items-center gap-3 rounded-nav px-3",
                      "text-body-medium transition-colors",
                      isActive
                        ? "bg-sidebar-active text-sidebar-strong"
                        : "text-sidebar-foreground hover:bg-sidebar-active hover:text-sidebar-strong",
                    )}
                  >
                    <Icon
                      strokeWidth={2.4}
                      aria-hidden
                      className={cn(
                        "size-5 shrink-0 transition-colors",
                        isActive
                          ? "text-sidebar-accent"
                          : "text-sidebar-foreground group-hover:text-sidebar-strong",
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                    {badge > 0 ? (
                      <span
                        aria-label={`${badge} unread`}
                        className={cn(
                          "ml-auto flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5",
                          "text-[10px] font-semibold tabular-nums",
                          isActive
                            ? "bg-sidebar-accent text-sidebar"
                            : "bg-brand-600 text-white",
                        )}
                      >
                        {badge > 9 ? "9+" : badge}
                      </span>
                    ) : null}
                  </a>
                )
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="flex-1" aria-hidden />

      <div className="flex shrink-0 items-center gap-2.5 rounded-tile bg-sidebar-active p-3">
        <UserAvatar
          initials={user.initials}
          size="sm"
          tone="solid"
        />

        <div className="min-w-0 flex-1">
          <p className="truncate text-body-medium text-sidebar-strong">
            {user.name}
          </p>
          <p className="truncate text-caption text-sidebar-muted">{user.role}</p>
        </div>

        {onLogout ? (
          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            className="shrink-0 rounded-sm text-sidebar-foreground transition-colors hover:text-sidebar-strong focus-visible:outline-sidebar-accent"
          >
            <LogOut className="size-[18px]" strokeWidth={2.4} aria-hidden />
          </button>
        ) : null}
      </div>
    </aside>
  )
}
