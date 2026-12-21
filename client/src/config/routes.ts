/**
 * Every route in the app. Import from here instead of writing string paths,
 * so links and navigation stay in sync when routes move.
 */
export const routes = {
  landing: "/",
  home: "/",
  dashboard: "/dashboard",
  login: "/login",
  newInvoice: "/invoices/new",
  invoiceHistory: "/invoices",
  services: "/services",
  reports: "/reports",
  adminOverview: "/admin",
  shops: "/shops",
  adminPayments: "/admin/payments",
  adminSupport: "/admin/support",
  support: "/support",
  shopSettings: "/settings",
  platformSettings: "/admin/settings",
} as const

/** Invoice detail pages use the number, e.g. `/invoices/INV-2026-0148`. */
export function invoiceDetailPath(invoiceNumber: string) {
  return `${routes.invoiceHistory}/${encodeURIComponent(invoiceNumber)}`
}
