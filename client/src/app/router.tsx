import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom"

import { ProtectedRoute } from "@/app/guards/protected-route"
import {
  PlatformAdminRoute,
  ShopAdminRoute,
  ShopRoute,
} from "@/app/guards/role-route"
import type { AppShellHandle } from "@/app/layouts/app-shell-handle"
import { AppShellLayout } from "@/app/layouts/app-shell-layout"
import { RootLayout } from "@/app/layouts/root-layout"
import { NotFoundPage } from "@/app/pages/not-found-page"
import { RouteErrorPage } from "@/app/pages/route-error-page"
import { LoginPage } from "@/features/auth"
import { DashboardPage } from "@/features/dashboard"
import {
  InvoiceDetailPage,
  InvoiceHistoryPage,
} from "@/features/invoice-history"
import { NewInvoicePage } from "@/features/invoices"
import { LandingPage } from "@/features/landing"
import { PlatformSettingsPage } from "@/features/platform-settings"
import { PlanPaymentsPage } from "@/features/plan-payments"
import { ReportsPage } from "@/features/reports"
import { ServicesPage } from "@/features/services"
import { ShopSettingsPage } from "@/features/shop-settings"
import { AdminOverviewPage, ManageShopsPage } from "@/features/shops"
import { SupportInboxPage, SupportPage } from "@/features/support"
import { routes } from "@/config/routes"
import { isDesktopRuntime } from "@/lib/desktop"

const dashboardHandle: AppShellHandle = {
  activeItem: "dashboard",
  title: "Dashboard",
  subtitle: (firstName) =>
    `Welcome back, ${firstName} — here's today's billing summary`,
  searchPlaceholder: "Search invoice # or customer…",
}

const newInvoiceHandle: AppShellHandle = {
  activeItem: "new-invoice",
  title: "New Invoice",
  subtitle: "Create an invoice for repair services and spare parts",
  searchPlaceholder: "Search invoice # or customer…",
}

const invoiceHistoryHandle: AppShellHandle = {
  activeItem: "invoice-history",
  title: "Invoice History",
  subtitle: "Search, filter and reopen past invoices",
  searchPlaceholder: "Search invoice # or customer…",
}

const invoiceDetailHandle: AppShellHandle = {
  activeItem: "invoice-history",
  title: "Invoice Details",
  subtitle: "Review invoice, payments and activity",
  searchPlaceholder: "Search invoice # or customer…",
}

const servicesHandle: AppShellHandle = {
  activeItem: "services",
  title: "Services & Items",
  subtitle: "Manage billable repair services and spare parts",
  searchPlaceholder: "Search services or items…",
}

const reportsHandle: AppShellHandle = {
  activeItem: "reports",
  title: "Reports",
  subtitle: "Daily and monthly billing summaries",
  searchPlaceholder: "Search reports…",
}

const adminOverviewHandle: AppShellHandle = {
  activeItem: "overview",
  title: "Platform overview",
  subtitle: "Monitor shops, earnings and payment activity",
  hideSearch: true,
}

const shopsHandle: AppShellHandle = {
  activeItem: "shops",
  title: "Manage shops",
  subtitle: "Add, edit and control access for every shop",
  searchPlaceholder: "Search shops or usernames…",
}

const paymentsHandle: AppShellHandle = {
  activeItem: "payments",
  title: "Plan payments",
  subtitle: "Review transfers, earnings and monthly payment activity",
  hideSearch: true,
}

const shopSettingsHandle: AppShellHandle = {
  activeItem: "shop-settings",
  title: "Shop settings",
  subtitle: "Manage your shop identity, account and password",
  hideSearch: true,
}

const platformSettingsHandle: AppShellHandle = {
  activeItem: "platform-settings",
  title: "Platform settings",
  subtitle: "Manage platform branding, support details and your account",
  hideSearch: true,
}

const supportInboxHandle: AppShellHandle = {
  activeItem: "support",
  title: "Support inbox",
  subtitle: "Reply to visitor and shop conversations",
  hideSearch: true,
}

const desktopShopSettingsHandle: AppShellHandle = {
  activeItem: "shop-settings",
  title: "Shop settings",
  subtitle: "Manage your shop identity, contact details and logo",
  hideSearch: true,
}

const onlineRoutes: RouteObject[] = [
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        element: <LandingPage />,
      },
      {
        element: (
          <ProtectedRoute>
            <AppShellLayout />
          </ProtectedRoute>
        ),
        children: [
          {
            element: <ShopRoute />,
            children: [
              {
                path: "dashboard",
                element: <DashboardPage />,
                handle: dashboardHandle,
              },
              {
                path: "invoices/new",
                element: <NewInvoicePage />,
                handle: newInvoiceHandle,
              },
              {
                path: "invoices",
                element: <InvoiceHistoryPage />,
                handle: invoiceHistoryHandle,
              },
              {
                path: "invoices/:invoiceNumber",
                element: <InvoiceDetailPage />,
                handle: invoiceDetailHandle,
              },
              {
                path: "services",
                element: <ServicesPage />,
                handle: servicesHandle,
              },
              {
                path: "reports",
                element: <ReportsPage />,
                handle: reportsHandle,
              },
              {
                element: <ShopAdminRoute />,
                children: [
                  {
                    path: "settings",
                    element: <ShopSettingsPage />,
                    handle: shopSettingsHandle,
                  },
                ],
              },
            ],
          },
          {
            element: <PlatformAdminRoute />,
            children: [
              {
                path: "admin",
                element: <AdminOverviewPage />,
                handle: adminOverviewHandle,
              },
              {
                path: "admin/support",
                element: <SupportInboxPage />,
                handle: supportInboxHandle,
              },
              {
                path: "admin/settings",
                element: <PlatformSettingsPage />,
                handle: platformSettingsHandle,
              },
              {
                path: "shops",
                element: <ManageShopsPage />,
                handle: shopsHandle,
              },
              {
                path: "admin/payments",
                element: <PlanPaymentsPage />,
                handle: paymentsHandle,
              },
            ],
          },
        ],
      },
      {
        path: "support",
        element: <SupportPage />,
      },
      {
        path: "login",
        element: <LoginPage />,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]

const desktopRoutes: RouteObject[] = [
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        element: <Navigate to={routes.dashboard} replace />,
      },
      {
        element: (
          <ProtectedRoute>
            <AppShellLayout />
          </ProtectedRoute>
        ),
        children: [
          {
            path: "dashboard",
            element: <DashboardPage />,
            handle: dashboardHandle,
          },
          {
            path: "invoices/new",
            element: <NewInvoicePage />,
            handle: newInvoiceHandle,
          },
          {
            path: "invoices",
            element: <InvoiceHistoryPage />,
            handle: invoiceHistoryHandle,
          },
          {
            path: "invoices/:invoiceNumber",
            element: <InvoiceDetailPage />,
            handle: invoiceDetailHandle,
          },
          {
            path: "services",
            element: <ServicesPage />,
            handle: servicesHandle,
          },
          {
            path: "reports",
            element: <ReportsPage />,
            handle: reportsHandle,
          },
          {
            path: "settings",
            element: <ShopSettingsPage />,
            handle: desktopShopSettingsHandle,
          },
        ],
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]

/**
 * Route table. Feature pages are imported here only — features never import
 * each other. Authenticated pages share `AppShellLayout` and provide their
 * navigation metadata through the route `handle`. The desktop build only
 * exposes the local shop workspace.
 */
export const router = createBrowserRouter(
  isDesktopRuntime() ? desktopRoutes : onlineRoutes,
)
