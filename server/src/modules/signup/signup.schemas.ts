import { z } from "zod"

const logoDataUrl = z
  .string()
  .max(6_000_000, "The selected image is too large.")
  .regex(
    /^data:image\/(png|jpeg|webp);base64,/,
    "Choose a PNG, JPEG or WebP image.",
  )
  .nullable()
  .optional()

/** Public self-serve registration: one shop plus its administrator account. */
export const signupSchema = z
  .object({
    shopName: z
      .string()
      .trim()
      .min(2, "Shop name must be at least 2 characters.")
      .max(120, "Shop name is too long."),
    shopPhone: z
      .string()
      .trim()
      .min(3, "Phone number is required.")
      .max(40, "Phone number is too long."),
    shopAddress: z
      .string()
      .trim()
      .max(200, "Address is too long.")
      .default(""),
    logoDataUrl,
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(120, "Name is too long."),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters.")
      .max(40, "Username is too long.")
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        "Use letters, numbers, dots, underscores or hyphens only.",
      ),
    email: z.email("Enter a valid email address.").max(254),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password is too long."),
  })
  .strict()

export type SignupInput = z.infer<typeof signupSchema>
