import { authResponseSchema } from "@/features/auth/model/auth"
import type { AuthUser } from "@/features/auth"
import { http } from "@/lib/http"
import type { AccountFormValues } from "@/lib/validation/account"
import type { ShopProfileFormValues } from "@/lib/validation/shop"

import { shopSettingsSchema, type ShopSettings } from "../model/shop-settings"

export interface UpdateShopSettingsPayload extends ShopProfileFormValues {
  logoUrl: string | null
  logoPublicId?: string | null
}

export async function fetchShopSettings(): Promise<ShopSettings> {
  const payload = await http.get<{ shop: unknown }>("/shop/settings")

  return shopSettingsSchema.parse(payload.shop)
}

export async function updateShopSettingsRequest(
  input: UpdateShopSettingsPayload,
): Promise<ShopSettings> {
  const payload = await http.patch<{ shop: unknown }>("/shop/settings", input)

  return shopSettingsSchema.parse(payload.shop)
}

export async function updateProfileRequest(
  input: AccountFormValues,
): Promise<AuthUser> {
  const payload = await http.patch<unknown>("/auth/profile", input)

  return authResponseSchema.parse(payload).user
}

export async function changePasswordRequest(input: {
  currentPassword: string
  newPassword: string
}): Promise<void> {
  await http.patch<void>("/auth/password", input, { retryAuth: false })
}
