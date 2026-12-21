import { setServers } from "node:dns"

import { connectDatabase, disconnectDatabase } from "../db/mongoose.js"
import { hashPassword } from "../lib/password.js"
import { UserModel } from "../modules/auth/user.model.js"
import { InvoiceModel } from "../modules/invoices/invoice.model.js"
import { PaymentModel } from "../modules/payments/payment.model.js"
import { ServiceModel } from "../modules/services/service.model.js"
import {
  ShopModel,
  shopNameKey,
  type ShopDocument,
} from "../modules/shops/shop.model.js"

/**
 * One-off migration for the multi-tenant rollout.
 *
 * Existing billing data is assigned to a default shop, and a shop-scoped admin
 * is created so the old billing workspace remains reachable. The existing
 * platform admin (an `admin` user without a shop) is left untouched.
 */
async function ensureDefaultShop(): Promise<ShopDocument> {
  const name = process.env.SEED_SHOP_NAME ?? "PrintFix Repair Shop"
  const nameKey = shopNameKey(name)
  const existing = await ShopModel.findOne({ nameKey })

  if (existing) return existing

  const anyShop = await ShopModel.findOne().sort({ createdAt: 1 })

  if (anyShop) return anyShop

  return ShopModel.create({
    name,
    nameKey,
    address: process.env.SEED_SHOP_ADDRESS ?? "Main Boulevard, Lahore",
    phone: process.env.SEED_SHOP_PHONE ?? "+92 300 0000000",
    isActive: true,
  })
}

async function ensureShopAdmin(shop: ShopDocument) {
  const username = (process.env.SEED_SHOP_USERNAME ?? "shop").toLowerCase()
  const email = (
    process.env.SEED_SHOP_EMAIL ?? "shop@printfix.local"
  ).toLowerCase()
  const password = process.env.SEED_SHOP_PASSWORD ?? "Shop@12345"
  const name = process.env.SEED_SHOP_OWNER_NAME ?? shop.name

  const existingOwner = await UserModel.findOne({
    shop: shop._id,
    role: "admin",
  })

  if (existingOwner) {
    if (existingOwner.isActive !== shop.isActive) {
      existingOwner.isActive = shop.isActive
      await existingOwner.save()
    }

    return existingOwner
  }

  const existingUser = await UserModel.findOne({
    $or: [{ username }, { email }],
  })

  if (existingUser) {
    if (!existingUser.shop && existingUser.role === "admin") {
      throw new Error(
        `The username "${username}" belongs to a platform administrator. ` +
          "Set SEED_SHOP_USERNAME and SEED_SHOP_EMAIL to unused values, then run the migration again.",
      )
    }

    if (existingUser.shop && existingUser.shop.toString() !== shop._id.toString()) {
      throw new Error(
        `The username "${username}" already belongs to another shop. ` +
          "Set SEED_SHOP_USERNAME and SEED_SHOP_EMAIL to unused values, then run the migration again.",
      )
    }

    existingUser.shop = shop._id
    existingUser.role = "admin"
    existingUser.name = name
    existingUser.isActive = shop.isActive
    await existingUser.save()

    return existingUser
  }

  return UserModel.create({
    username,
    email,
    name,
    passwordHash: await hashPassword(password),
    role: "admin",
    shop: shop._id,
    isActive: shop.isActive,
  })
}

async function main() {
  const dnsServers = process.env.MONGODB_DNS_SERVERS

  if (dnsServers) {
    setServers(dnsServers.split(",").map((server) => server.trim()))
  }

  await connectDatabase()

  const shop = await ensureDefaultShop()
  const owner = await ensureShopAdmin(shop)

  const missingShop = {
    $or: [{ shop: { $exists: false } }, { shop: null }],
  }

  const [services, invoices, payments, staff] = await Promise.all([
    ServiceModel.updateMany(missingShop, { $set: { shop: shop._id } }),
    InvoiceModel.updateMany(missingShop, { $set: { shop: shop._id } }),
    PaymentModel.updateMany(missingShop, { $set: { shop: shop._id } }),
    UserModel.updateMany(
      { ...missingShop, role: "staff" },
      { $set: { shop: shop._id } },
    ),
  ])

  console.log("[migrate:shops] Multi-tenant data ready")
  console.log(`  shop:          ${shop.name} (${shop._id.toString()})`)
  console.log(`  shop login:    ${owner.username} / ${owner.email}`)
  console.log(`  services:      ${services.modifiedCount} assigned`)
  console.log(`  invoices:      ${invoices.modifiedCount} assigned`)
  console.log(`  payments:      ${payments.modifiedCount} assigned`)
  console.log(`  staff users:   ${staff.modifiedCount} assigned`)
  console.log(
    "  platform admin: existing admin users without a shop remain platform administrators",
  )

  if (!process.env.SEED_SHOP_PASSWORD) {
    console.log("  shop password: Shop@12345 (default; change after signing in)")
  }
}

main()
  .catch((error) => {
    console.error("[migrate:shops] failed", error)
    process.exitCode = 1
  })
  .finally(async () => {
    await disconnectDatabase()
  })
