import { env } from "../../config/env.js"
import { ApiError } from "../../lib/api-error.js"
import { deleteCloudinaryImage, uploadImage } from "../../lib/cloudinary.js"
import { hashPassword } from "../../lib/password.js"
import { addTrialDays } from "../../lib/trial.js"
import { UserModel } from "../auth/user.model.js"
import { getPlatformSettings } from "../platform/platform.service.js"
import { ShopModel, shopNameKey } from "../shops/shop.model.js"
import { SupportConversationModel } from "../support/conversation.model.js"

import type { SignupInput } from "./signup.schemas.js"

export interface TrialSignupResult {
  shop: {
    id: string
    name: string
    trialEndsAt: string
  }
  user: {
    id: string
    name: string
    username: string
    email: string
  }
}

function isDuplicateKey(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  )
}

/**
 * Creates a self-serve shop and its administrator account, then starts the
 * platform-configured trial. The account is created with the same rules used by
 * the platform-admin shop editor, without exposing that route publicly.
 */
export async function createTrialShop(
  input: SignupInput,
): Promise<TrialSignupResult> {
  const shopName = input.shopName.trim()
  const nameKey = shopNameKey(shopName)
  const username = input.username.trim().toLowerCase()
  const email = input.email.trim().toLowerCase()
  const { pricing } = await getPlatformSettings()

  if (pricing.trialDays <= 0) {
    throw new ApiError(
      "The free trial is not available right now. Please contact us to get started.",
      403,
      { code: "TRIAL_UNAVAILABLE" },
    )
  }

  const [existingShop, usernameOwner, emailOwner] = await Promise.all([
    ShopModel.findOne({ nameKey }).select("_id").lean(),
    UserModel.findOne({ username }).select("_id role phone").lean(),
    UserModel.findOne({ email }).select("_id role phone").lean(),
  ])

  if (existingShop) {
    throw ApiError.conflict("A shop with this name already exists.")
  }

  // A visitor who chatted before signing up keeps the same user document, so
  // their support history is preserved when they become the shop admin.
  if (usernameOwner && usernameOwner.role !== "visitor") {
    throw ApiError.conflict(
      "A user with this username or email already exists.",
    )
  }

  if (emailOwner && emailOwner.role !== "visitor") {
    throw ApiError.conflict(
      "A user with this username or email already exists.",
    )
  }

  if (
    usernameOwner &&
    emailOwner &&
    !usernameOwner._id.equals(emailOwner._id)
  ) {
    throw ApiError.conflict(
      "A user with this username or email already exists.",
    )
  }

  const visitorToUpgrade = emailOwner ?? usernameOwner

  const passwordHash = await hashPassword(input.password)
  const planStartedAt = new Date()
  const trialEndsAt = addTrialDays(pricing.trialDays, planStartedAt)
  const shop = await ShopModel.create({
    name: shopName,
    nameKey,
    address: input.shopAddress,
    phone: input.shopPhone,
    logoUrl: null,
    logoPublicId: null,
    trialEndsAt,
    plan: "trial",
    planStartedAt,
    planExpiresAt: trialEndsAt,
    isActive: true,
  })

  try {
    if (input.logoDataUrl) {
      const image = await uploadImage(
        input.logoDataUrl,
        `${env.cloudinary.folder}/shops/${shop._id}`,
      )

      shop.logoUrl = image.url
      shop.logoPublicId = image.publicId
      await shop.save()
    }

    const user = visitorToUpgrade
      ? await UserModel.findByIdAndUpdate(
          visitorToUpgrade._id,
          {
            $set: {
              username,
              email,
              name: input.name.trim(),
              passwordHash,
              role: "admin",
              shop: shop._id,
              isActive: true,
            },
          },
          { new: true, runValidators: true },
        )
      : await UserModel.create({
          username,
          email,
          name: input.name.trim(),
          passwordHash,
          role: "admin",
          isActive: true,
          shop: shop._id,
        })

    if (!user) {
      throw new Error("The shop account could not be created.")
    }

    if (visitorToUpgrade) {
      // Keep the admin inbox snapshot in sync with the upgraded account.
      await SupportConversationModel.updateMany(
        { user: visitorToUpgrade._id },
        {
          $set: {
            visitorName: input.name.trim(),
            visitorEmail: email,
            shopName: shop.name,
          },
        },
      )
    }

    return {
      shop: {
        id: shop._id.toString(),
        name: shop.name,
        trialEndsAt: trialEndsAt.toISOString(),
      },
      user: {
        id: user._id.toString(),
        name: user.name,
        username: user.username,
        email: user.email,
      },
    }
  } catch (error) {
    const logoPublicId = shop.logoPublicId

    await Promise.all([
      ShopModel.deleteOne({ _id: shop._id }),
      logoPublicId
        ? deleteCloudinaryImage(logoPublicId)
        : Promise.resolve(),
    ])

    if (isDuplicateKey(error)) {
      throw ApiError.conflict(
        "A shop with this name or an account with this username or email already exists.",
      )
    }

    throw error
  }
}
