import {
  ChartColumn,
  FilePlus,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  MessagesSquare,
  ReceiptText,
  Settings,
  Store,
  Wrench,
  type LucideIcon,
} from "lucide-react"

import { routes } from "./routes"

export type NavItemKey =
  | "dashboard"
  | "new-invoice"
  | "invoice-history"
  | "services"
  | "reports"
  | "overview"
  | "shops"
  | "payments"
  | "support"
  | "chat"
  | "shop-settings"
  | "platform-settings"

export interface NavItem {
  key: NavItemKey
  label: string
  href: string
  icon: LucideIcon
  /**
   * Some entries open an in-app surface instead of navigating. The host layout
   * handles the action; href remains a deep-link fallback.
   */
  action?: "support-chat"
}

export interface NavSection {
  label: string
  items: NavItem[]
}

/**
 * Sidebar navigation. Keep labels/icons here so the sidebar, mobile drawer and
 * future breadcrumbs all read the same source.
 */
export const mainNav: NavItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: routes.dashboard,
    icon: LayoutGrid,
  },
  {
    key: "new-invoice",
    label: "New Invoice",
    href: routes.newInvoice,
    icon: FilePlus,
  },
  {
    key: "invoice-history",
    label: "Invoice History",
    href: routes.invoiceHistory,
    icon: FileText,
  },
  {
    key: "services",
    label: "Services & Items",
    href: routes.services,
    icon: Wrench,
  },
  {
    key: "reports",
    label: "Reports",
    href: routes.reports,
    icon: ChartColumn,
  },
]

/** Platform-admin navigation. Shop billing pages are intentionally absent. */
export const platformNavSections: NavSection[] = [
  {
    label: "Menu",
    items: [
      {
        key: "overview",
        label: "Overview",
        href: routes.adminOverview,
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Management",
    items: [
      {
        key: "shops",
        label: "Manage Shops",
        href: routes.shops,
        icon: Store,
      },
      {
        key: "payments",
        label: "Payments",
        href: routes.adminPayments,
        icon: ReceiptText,
      },
      {
        key: "support",
        label: "Support inbox",
        href: routes.adminSupport,
        icon: MessagesSquare,
      },
      {
        key: "platform-settings",
        label: "Platform settings",
        href: routes.platformSettings,
        icon: Settings,
      },
    ],
  },
]

/** Shop navigation used by shop staff. Shop settings are admin-only. */
export const shopNavSections: NavSection[] = [
  {
    label: "Menu",
    items: mainNav,
  },
]

/** Shop administrators also manage their own shop identity and account. */
export const shopAdminNavSections: NavSection[] = [
  {
    label: "Menu",
    items: mainNav,
  },
  {
    label: "Management",
    items: [
      {
        key: "chat",
        label: "Chat with admin",
        href: routes.support,
        icon: MessagesSquare,
        action: "support-chat",
      },
      {
        key: "shop-settings",
        label: "Shop settings",
        href: routes.shopSettings,
        icon: Settings,
      },
    ],
  },
]

/** Offline desktop navigation: shop settings only, no online support chat. */
export const desktopNavSections: NavSection[] = [
  {
    label: "Menu",
    items: mainNav,
  },
  {
    label: "Management",
    items: [
      {
        key: "shop-settings",
        label: "Shop settings",
        href: routes.shopSettings,
        icon: Settings,
      },
    ],
  },
]
