import { z } from "zod"

import { http } from "@/lib/http"

import type { ShopProfileFormValues } from "@/lib/validation/shop"

const desktopShopSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  phone: z.string(),
  logoUrl: z.string().nullable(),
  isActive: z.boolean(),
})

const desktopSessionSchema = z.object({
  trial: z.object({
    status: z.enum(["not_started", "active", "expired"]),
    startedAt: z.string().nullable(),
    expiresAt: z.string().nullable(),
    expired: z.boolean(),
  }),
  shop: desktopShopSchema.nullable(),
})

export type DesktopShop = z.infer<typeof desktopShopSchema>
export type DesktopSession = z.infer<typeof desktopSessionSchema>

export async function fetchDesktopSession(): Promise<DesktopSession> {
  const payload = await http.get<unknown>("/desktop/session")
  return desktopSessionSchema.parse(payload)
}

export async function startTrialRequest(): Promise<DesktopSession> {
  const payload = await http.post<unknown>("/desktop/start-trial")
  return desktopSessionSchema.parse(payload)
}

export interface SetupShopInput extends ShopProfileFormValues {
  logoUrl: string | null
}

export async function setupShopRequest(
  input: SetupShopInput,
): Promise<DesktopShop> {
  const payload = await http.post<{ shop: unknown }>("/desktop/shop", input)
  return desktopShopSchema.parse(payload.shop)
}
