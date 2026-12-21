import { http } from "@/lib/http"

import type {
  PlanType,
  ShopFormValues,
  ShopItem,
  ShopListParams,
  ShopListResult,
  ShopOverview,
} from "../model/shop"

interface ShopLoginApi {
  id: string
  username: string
  email: string
  name: string
}

interface ShopApi {
  id: string
  name: string
  address: string
  phone: string
  logoUrl: string | null
  isActive: boolean
  login: ShopLoginApi | null
  plan: string | null
  planStartedAt: string | null
  planExpiresAt: string | null
  memberSinceDays: number
  createdAt: string
  updatedAt: string
}

interface ShopListApiResponse {
  items: ShopApi[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  counts: {
    all: number
    active: number
    inactive: number
  }
}

interface ShopOverviewApi {
  totals: ShopOverview["totals"]
  recentShops: ShopApi[]
}

function toShop(shop: ShopApi): ShopItem {
  return {
    id: shop.id,
    name: shop.name,
    address: shop.address,
    phone: shop.phone,
    logoUrl: shop.logoUrl,
    isActive: shop.isActive,
    login: shop.login,
    plan: (shop.plan as PlanType) ?? null,
    planStartedAt: shop.planStartedAt,
    planExpiresAt: shop.planExpiresAt,
    memberSinceDays: shop.memberSinceDays ?? 0,
    createdAt: shop.createdAt,
    updatedAt: shop.updatedAt,
  }
}

export async function listShops(
  params: ShopListParams,
): Promise<ShopListResult> {
  const response = await http.get<ShopListApiResponse>("/shops", {
    query: {
      q: params.q?.trim() || undefined,
      status: params.status,
      page: params.page,
      pageSize: params.pageSize,
    },
  })

  return {
    ...response,
    items: response.items.map(toShop),
  }
}

export async function fetchShopOverview(): Promise<ShopOverview> {
  const response = await http.get<ShopOverviewApi>("/shops/overview")

  return {
    totals: response.totals,
    recentShops: response.recentShops.map(toShop),
  }
}

function toPayload(values: ShopFormValues) {
  return {
    name: values.name,
    address: values.address,
    phone: values.phone,
    username: values.username,
    email: values.email,
    logoUrl: values.logoUrl,
    ...(values.logoPublicId !== undefined
      ? { logoPublicId: values.logoPublicId }
      : {}),
    ...(values.password ? { password: values.password } : {}),
  }
}

export async function createShopRequest(values: ShopFormValues) {
  const response = await http.post<{ shop: ShopApi }>(
    "/shops",
    toPayload(values),
  )

  return toShop(response.shop)
}

export async function updateShopRequest(
  id: string,
  values: ShopFormValues,
) {
  const response = await http.patch<{ shop: ShopApi }>(
    `/shops/${encodeURIComponent(id)}`,
    toPayload(values),
  )

  return toShop(response.shop)
}

export async function setShopActiveRequest(id: string, isActive: boolean) {
  const response = await http.patch<{ shop: ShopApi }>(
    `/shops/${encodeURIComponent(id)}/status`,
    { isActive },
  )

  return toShop(response.shop)
}

export async function setShopPlanRequest(id: string, plan: string) {
  const response = await http.patch<{ shop: ShopApi }>(
    `/shops/${encodeURIComponent(id)}/plan`,
    { plan },
  )
  return toShop(response.shop)
}

export async function deleteShopRequest(id: string) {
  const response = await http.delete<{
    shop: { id: string; name: string }
  }>(`/shops/${encodeURIComponent(id)}`)

  return response.shop
}
