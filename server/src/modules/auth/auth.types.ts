export type UserRole = "admin" | "staff" | "visitor"
export type UserPlan =
  | "trial"
  | "monthly"
  | "six-months"
  | "one-year"
  | "lifetime"

/** The only user shape that ever leaves the API. */
export interface PublicUser {
  id: string
  username: string
  email: string
  name: string
  role: UserRole
  /** Null for a platform administrator; set for every shop account. */
  shopId: string | null
  shopName: string | null
  /** Current plan for shop users; null for platform administrators. */
  plan: UserPlan | null
  /** Current plan expiry; null for lifetime plans and platform administrators. */
  planExpiresAt: string | null
  /** Null for platform admins and platform-managed shops. */
  trialEndsAt: string | null
  /** True once a self-serve shop trial has elapsed. */
  trialExpired: boolean
  lastLoginAt: string | null
}

export interface AuthResult {
  user: PublicUser
  accessToken: string
  refreshToken: string
}
