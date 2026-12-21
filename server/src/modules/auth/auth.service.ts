import { ApiError } from "../../lib/api-error.js"
import {
  DUMMY_PASSWORD_HASH,
  hashPassword,
  verifyPassword,
} from "../../lib/password.js"
import { isTrialExpired } from "../../lib/trial.js"
import {
  hashToken,
  refreshExpiryDate,
  signAccessToken,
  signRefreshToken,
  tokensMatch,
  verifyRefreshToken,
} from "../../lib/token.js"

import type { AuthResult, PublicUser, UserPlan } from "./auth.types.js"
import type {
  ChangePasswordInput,
  LoginInput,
  UpdateProfileInput,
} from "./auth.schemas.js"
import { SessionModel } from "./session.model.js"
import { UserModel, type UserDocument } from "./user.model.js"
import { ShopModel } from "../shops/shop.model.js"

export interface LoginContext extends LoginInput {
  userAgent?: string
  ip?: string
}

interface ActiveShop {
  name: string
  trialEndsAt: Date | null
  plan: UserPlan | null
  planExpiresAt: Date | null
}

function toPublicUser(
  user: UserDocument,
  shop: ActiveShop | null,
): PublicUser {
  const plan =
    shop?.plan ?? (shop?.trialEndsAt ? "trial" : null)
  let effectiveExpiresAt: Date | null = null
  if (shop && plan !== "lifetime") {
    effectiveExpiresAt = shop.planExpiresAt ?? shop.trialEndsAt
  }

  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    name: user.name,
    role: user.role,
    shopId: user.shop ? user.shop.toString() : null,
    shopName: shop?.name ?? null,
    plan,
    planExpiresAt: effectiveExpiresAt?.toISOString() ?? null,
    trialEndsAt: effectiveExpiresAt?.toISOString() ?? null,
    trialExpired: isTrialExpired(effectiveExpiresAt),
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
  }
}

async function loadActiveShop(user: UserDocument): Promise<ActiveShop | null> {
  if (!user.shop) return null

  const shop = await ShopModel.findById(user.shop)
    .select("name isActive trialEndsAt plan planExpiresAt")
    .lean<{
      name: string
      isActive: boolean
      trialEndsAt?: Date | null
      plan?: UserPlan | null
      planExpiresAt?: Date | null
    } | null>()

  if (!shop || !shop.isActive) return null

  return {
    name: shop.name,
    trialEndsAt: shop.trialEndsAt ?? null,
    plan: shop.plan ?? (shop.trialEndsAt ? "trial" : null),
    planExpiresAt: shop.planExpiresAt ?? null,
  }
}

function inactiveAccountError(user: UserDocument) {
  if (user.shop) {
    return new ApiError(
      "This shop is inactive. Please contact the platform administrator.",
      403,
      { code: "SHOP_INACTIVE" },
    )
  }

  return new ApiError("Your account is inactive.", 403, {
    code: "ACCOUNT_INACTIVE",
  })
}

function invalidCredentials() {
  return new ApiError("Invalid username or password.", 401, {
    code: "INVALID_CREDENTIALS",
  })
}

function invalidSession(message = "Your session has expired. Please sign in again.") {
  return new ApiError(message, 401, { code: "SESSION_EXPIRED" })
}

export async function login(input: LoginContext): Promise<AuthResult> {
  const identifier = input.identifier.trim().toLowerCase()

  const user = await UserModel.findOne({
    role: { $ne: "visitor" },
    $or: [{ username: identifier }, { email: identifier }],
  }).select("+passwordHash")

  if (!user) {
    // Burn the same bcrypt cost as a real comparison.
    await verifyPassword(input.password, DUMMY_PASSWORD_HASH)
    throw invalidCredentials()
  }

  const passwordMatches = await verifyPassword(input.password, user.passwordHash)

  if (!passwordMatches) {
    throw invalidCredentials()
  }

  const shop = await loadActiveShop(user)

  if (!user.isActive || (user.shop && !shop)) {
    throw inactiveAccountError(user)
  }

  user.lastLoginAt = new Date()
  await user.save()

  const session = await SessionModel.create({
    user: user._id,
    tokenHash: "pending",
    userAgent: input.userAgent ?? null,
    ip: input.ip ?? null,
    expiresAt: refreshExpiryDate(),
  })

  const refreshToken = signRefreshToken(
    user._id.toString(),
    session._id.toString(),
  )

  session.tokenHash = hashToken(refreshToken)
  await session.save()

  return {
    user: toPublicUser(user, shop),
    accessToken: signAccessToken(user._id.toString()),
    refreshToken,
  }
}

/**
 * Rotates the refresh token on every use. If a previously rotated token is
 * presented again, the session is revoked (possible token theft/replay).
 */
export async function refresh(refreshToken: string): Promise<AuthResult> {
  if (!refreshToken) {
    throw invalidSession("No active session. Please sign in.")
  }

  let claims

  try {
    claims = verifyRefreshToken(refreshToken)
  } catch {
    throw invalidSession()
  }

  const session = await SessionModel.findById(claims.sid)

  if (
    !session ||
    session.user.toString() !== claims.sub ||
    session.expiresAt.getTime() <= Date.now()
  ) {
    if (session) await session.deleteOne()
    throw invalidSession()
  }

  if (!tokensMatch(hashToken(refreshToken), session.tokenHash)) {
    // A valid-looking but already-rotated token was replayed.
    await session.deleteOne()
    throw invalidSession("Your session is no longer valid. Please sign in again.")
  }

  const user = await UserModel.findById(claims.sub)

  if (!user || !user.isActive || user.role === "visitor") {
    await session.deleteOne()
    throw invalidSession("Your account is not active.")
  }

  const shop = await loadActiveShop(user)

  if (user.shop && !shop) {
    await session.deleteOne()
    throw invalidSession(
      "This shop is inactive. Please contact the platform administrator.",
    )
  }

  const nextRefreshToken = signRefreshToken(
    user._id.toString(),
    session._id.toString(),
  )

  session.tokenHash = hashToken(nextRefreshToken)
  session.expiresAt = refreshExpiryDate()
  await session.save()

  return {
    user: toPublicUser(user, shop),
    accessToken: signAccessToken(user._id.toString()),
    refreshToken: nextRefreshToken,
  }
}

export async function logout(refreshToken: string | undefined) {
  if (!refreshToken) return

  try {
    const claims = verifyRefreshToken(refreshToken)
    await SessionModel.deleteOne({ _id: claims.sid, user: claims.sub })
  } catch {
    // The cookie is cleared by the controller regardless.
  }
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await UserModel.findById(userId)

  if (!user || !user.isActive || user.role === "visitor") {
    throw invalidSession("Your account is not active. Please contact an administrator.")
  }

  const shop = await loadActiveShop(user)

  if (user.shop && !shop) {
    throw invalidSession(
      "This shop is inactive. Please contact the platform administrator.",
    )
  }

  return toPublicUser(user, shop)
}

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<PublicUser> {
  const user = await UserModel.findById(userId)

  if (!user || !user.isActive) {
    throw invalidSession(
      "Your account is not active. Please contact an administrator.",
    )
  }

  if (input.username) {
    const username = input.username.trim().toLowerCase()
    const duplicate = await UserModel.findOne({
      username,
      _id: { $ne: user._id },
    })
      .select("_id")
      .lean()

    if (duplicate) {
      throw ApiError.conflict("This username is already in use.")
    }

    user.username = username
  }

  if (input.email) {
    const email = input.email.trim().toLowerCase()
    const duplicate = await UserModel.findOne({
      email,
      _id: { $ne: user._id },
    })
      .select("_id")
      .lean()

    if (duplicate) {
      throw ApiError.conflict("This email address is already in use.")
    }

    user.email = email
  }

  if (input.name) user.name = input.name.trim()

  await user.save()

  const shop = await loadActiveShop(user)

  if (user.shop && !shop) {
    throw invalidSession(
      "This shop is inactive. Please contact the platform administrator.",
    )
  }

  return toPublicUser(user, shop)
}

export async function changePassword(
  userId: string,
  input: ChangePasswordInput,
): Promise<void> {
  const user = await UserModel.findById(userId).select("+passwordHash")

  if (!user || !user.isActive) {
    throw invalidSession(
      "Your account is not active. Please contact an administrator.",
    )
  }

  const passwordMatches = await verifyPassword(
    input.currentPassword,
    user.passwordHash,
  )

  if (!passwordMatches) {
    throw new ApiError("Your current password is incorrect.", 400, {
      code: "INVALID_CURRENT_PASSWORD",
    })
  }

  user.passwordHash = await hashPassword(input.newPassword)
  await user.save()

  // A password change revokes every existing session, including this one.
  await SessionModel.deleteMany({ user: user._id })
}
