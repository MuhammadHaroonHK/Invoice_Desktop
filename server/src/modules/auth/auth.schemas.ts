import { z } from "zod"

/**
 * `identifier` accepts either the username or the email address.
 * Password limits are deliberately broad at login; account creation enforces
 * the bcrypt 72-byte ceiling.
 */
export const loginSchema = z
  .object({
    identifier: z
      .string()
      .trim()
      .min(1, "Enter your username or email.")
      .max(120, "Username or email is too long."),
    password: z
      .string()
      .min(1, "Enter your password.")
      .max(72, "Password is too long."),
  })
  .strict()

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(120, "Name is too long.")
      .optional(),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters.")
      .max(40, "Username is too long.")
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        "Use letters, numbers, dots, underscores or hyphens only.",
      )
      .optional(),
    email: z.email("Enter a valid email address.").max(254).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  })

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Enter your current password.")
      .max(72, "Password is too long."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(72, "Password is too long."),
  })
  .strict()
  .refine((value) => value.currentPassword !== value.newPassword, {
    path: ["newPassword"],
    message: "Choose a password that is different from your current one.",
  })

export type LoginInput = z.infer<typeof loginSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
