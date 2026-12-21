import { Navigate, Outlet } from "react-router-dom"

import { routes } from "@/config/routes"
import { isPlatformAdmin, useAuth } from "@/features/auth"

/**
 * Shop billing area. Platform administrators are redirected to their console
 * instead of seeing shop-scoped invoices, services or reports.
 */
export function ShopRoute() {
  const { user } = useAuth()

  if (!user) return null

  if (!user.shopId) {
    return <Navigate to={routes.adminOverview} replace />
  }

  return <Outlet />
}

/** Shop settings are restricted to the shop's administrator account. */
export function ShopAdminRoute() {
  const { user } = useAuth()

  if (!user) return null

  if (!user.shopId || user.role !== "admin") {
    return <Navigate to={routes.dashboard} replace />
  }

  return <Outlet />
}

/** Platform console. Shop accounts are sent back to their own workspace. */
export function PlatformAdminRoute() {
  const { user } = useAuth()

  if (!user) return null

  if (!isPlatformAdmin(user)) {
    return <Navigate to={routes.dashboard} replace />
  }

  return <Outlet />
}
