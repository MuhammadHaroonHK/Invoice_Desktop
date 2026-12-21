import { z } from "zod"

/**
 * Shared account and password validation for every settings surface.
 * Shop admins and platform admins use the same sign-in account rules.
 */
export const accountFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your name with at least 2 characters.")
    .max(120, "Keep your name under 120 characters."),
  username: z
    .string()
    .trim()
    .min(3, "Enter a username with at least 3 characters.")
    .max(40, "Keep the username under 40 characters.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Use letters, numbers, dots, underscores or hyphens only.",
    ),
  email: z.email("Enter a valid email address.").max(254),
})

export type AccountFormValues = z.infer<typeof accountFormSchema>

export const passwordFormSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Enter your current password.")
      .max(72, "Password is too long."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(72, "Password is too long."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    path: ["newPassword"],
    message: "Choose a password that is different from your current one.",
  })

export type PasswordFormValues = z.infer<typeof passwordFormSchema>
