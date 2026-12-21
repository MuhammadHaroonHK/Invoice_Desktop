import { z } from "zod"

export const authUserSchema = z.object({
  id: z.string(),
  username: z.string(),
  email: z.email(),
  name: z.string(),
  role: z.enum(["admin", "staff"]),
  /** Null for platform administrators; set for every shop account. */
  shopId: z.string().nullable(),
  shopName: z.string().nullable(),
  plan: z.enum(["trial", "monthly", "six-months", "one-year", "lifetime"]).nullable(),
  planExpiresAt: z.string().nullable(),
  trialEndsAt: z.string().nullable(),
  trialExpired: z.boolean(),
  lastLoginAt: z.string().nullable(),
})

export type AuthUser = z.infer<typeof authUserSchema>

/** A platform administrator is an admin account that is not tied to a shop. */
export function isPlatformAdmin(user: AuthUser | null | undefined) {
  return Boolean(user && user.role === "admin" && !user.shopId)
}

export function isShopUser(user: AuthUser | null | undefined) {
  return Boolean(user?.shopId)
}

/** Platform-managed shops have no trial end date and never expire. */
export function isTrialExpired(user: AuthUser | null | undefined) {
  if (!user?.shopId || !user.trialEndsAt) return false

  return user.trialExpired || Date.parse(user.trialEndsAt) <= Date.now()
}

export function accountRoleLabel(user: AuthUser) {
  if (isPlatformAdmin(user)) return "Administrator"
  if (user.role === "admin") return "Shop administrator"

  return "Staff"
}

export const authResponseSchema = z.object({
  user: authUserSchema,
})

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Enter your username.")
    .max(120, "Username is too long."),
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(72, "Password is too long."),
})

export type LoginInput = z.infer<typeof loginSchema>
