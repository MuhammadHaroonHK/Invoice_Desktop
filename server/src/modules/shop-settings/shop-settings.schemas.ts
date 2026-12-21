import { z } from "zod"

import { isCloudinaryUrl } from "../../lib/cloudinary.js"

export const updateOwnShopSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Shop name must be at least 2 characters.")
      .max(120, "Shop name is too long.")
      .optional(),
    address: z
      .string()
      .trim()
      .max(200, "Address is too long.")
      .optional(),
    phone: z
      .string()
      .trim()
      .min(3, "Phone number is required.")
      .max(40, "Phone number is too long.")
      .optional(),
    logoUrl: z
      .string()
      .trim()
      .max(2048, "Logo URL is too long.")
      .nullable()
      .optional()
      .refine(
        (value) => !value || isCloudinaryUrl(value),
        "Upload the logo through the app so it is stored securely.",
      ),
    logoPublicId: z
      .string()
      .trim()
      .max(255, "Logo public id is too long.")
      .nullable()
      .optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  })

export type UpdateOwnShopInput = z.infer<typeof updateOwnShopSchema>
