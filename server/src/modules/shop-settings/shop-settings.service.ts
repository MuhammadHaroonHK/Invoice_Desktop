import { ApiError } from "../../lib/api-error.js"
import { deleteCloudinaryImage } from "../../lib/cloudinary.js"
import { ShopModel, shopNameKey, type Shop } from "../shops/shop.model.js"

import type { UpdateOwnShopInput } from "./shop-settings.schemas.js"

export interface PublicOwnShop {
  id: string
  name: string
  address: string
  phone: string
  logoUrl: string | null
  isActive: boolean
}

function toPublic(shop: Shop & { _id: unknown }): PublicOwnShop {
  return {
    id: String(shop._id),
    name: shop.name,
    address: shop.address,
    phone: shop.phone,
    logoUrl: shop.logoUrl ?? null,
    isActive: shop.isActive,
  }
}

async function findShop(shopId: string) {
  const shop = await ShopModel.findById(shopId)

  if (!shop) {
    throw ApiError.notFound("Shop not found.")
  }

  return shop
}

export async function getShopBranding(
  shopId: string,
): Promise<PublicOwnShop> {
  const shop = await findShop(shopId)

  if (!shop.isActive) {
    throw ApiError.forbidden(
      "This shop is inactive. Please contact the platform administrator.",
    )
  }

  return toPublic(shop.toObject())
}

export async function getOwnShopSettings(
  shopId: string,
): Promise<PublicOwnShop> {
  return getShopBranding(shopId)
}

export async function updateOwnShopSettings(
  shopId: string,
  input: UpdateOwnShopInput,
): Promise<PublicOwnShop> {
  const shop = await findShop(shopId)
  const previousLogoPublicId = shop.logoPublicId

  if (input.name !== undefined) {
    const nameKey = shopNameKey(input.name)
    const duplicate = await ShopModel.findOne({
      nameKey,
      _id: { $ne: shop._id },
    })
      .select("_id")
      .lean()

    if (duplicate) {
      throw ApiError.conflict("A shop with this name already exists.")
    }

    shop.name = input.name
    shop.nameKey = nameKey
  }

  if (input.address !== undefined) shop.address = input.address
  if (input.phone !== undefined) shop.phone = input.phone

  if (input.logoUrl !== undefined) {
    shop.logoUrl = input.logoUrl || null
    if (!shop.logoUrl) shop.logoPublicId = null
  }

  if (input.logoPublicId !== undefined) {
    shop.logoPublicId = input.logoPublicId || null
  }

  await shop.save()

  if (
    previousLogoPublicId &&
    previousLogoPublicId !== shop.logoPublicId
  ) {
    await deleteCloudinaryImage(previousLogoPublicId)
  }

  return toPublic(shop.toObject())
}
