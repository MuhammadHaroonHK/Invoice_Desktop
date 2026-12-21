import { z } from "zod"

/** Shared shop identity rules for shop settings and the public trial signup. */
export const shopProfileFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter a shop name with at least 2 characters.")
    .max(120, "Keep the shop name under 120 characters."),
  phone: z
    .string()
    .trim()
    .min(3, "Enter a contact phone number.")
    .max(40, "Keep the phone number under 40 characters."),
  address: z
    .string()
    .trim()
    .max(200, "Keep the address under 200 characters."),
})

export type ShopProfileFormValues = z.infer<typeof shopProfileFormSchema>
