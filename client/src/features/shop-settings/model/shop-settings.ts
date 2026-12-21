import { z } from "zod"

export const shopSettingsSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  phone: z.string(),
  logoUrl: z.string().nullable(),
  isActive: z.boolean(),
})

export type ShopSettings = z.infer<typeof shopSettingsSchema>

