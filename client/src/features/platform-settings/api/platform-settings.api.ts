import { authResponseSchema } from "@/features/auth/model/auth"
import type { AuthUser } from "@/features/auth"
import type { PlatformPricing } from "@/lib/platform-pricing"
import type { PlatformPaymentAccount } from "@/lib/platform-payment-account"
import { http } from "@/lib/http"
import type { AccountFormValues } from "@/lib/validation/account"

import {
  platformSettingsSchema,
  type PlatformSettings,
} from "../model/platform-settings"

export interface UpdatePlatformSettingsPayload {
  name?: string
  supportEmail?: string
  supportPhone?: string
  whatsappNumber?: string
  address?: string
  pricing?: PlatformPricing
  paymentAccount?: PlatformPaymentAccount
  logoUrl?: string | null
  logoPublicId?: string | null
}

export async function fetchPlatformSettings(): Promise<PlatformSettings> {
  const payload = await http.get<{ platform: unknown }>("/platform/settings")

  return platformSettingsSchema.parse(payload.platform)
}

export async function updatePlatformSettingsRequest(
  input: UpdatePlatformSettingsPayload,
): Promise<PlatformSettings> {
  const payload = await http.patch<{ platform: unknown }>(
    "/platform/settings",
    input,
  )

  return platformSettingsSchema.parse(payload.platform)
}

export async function updatePlatformProfileRequest(
  input: AccountFormValues,
): Promise<AuthUser> {
  const payload = await http.patch<unknown>("/auth/profile", input)

  return authResponseSchema.parse(payload).user
}

export async function changePlatformPasswordRequest(input: {
  currentPassword: string
  newPassword: string
}): Promise<void> {
  await http.patch<void>("/auth/password", input, { retryAuth: false })
}
