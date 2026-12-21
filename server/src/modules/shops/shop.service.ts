import { Types, type QueryFilter } from "mongoose"

import { ApiError } from "../../lib/api-error.js"
import { deleteCloudinaryImage } from "../../lib/cloudinary.js"
import { hashPassword } from "../../lib/password.js"
import { SessionModel } from "../auth/session.model.js"
import { UserModel } from "../auth/user.model.js"
import { InvoiceModel } from "../invoices/invoice.model.js"
import { PaymentModel } from "../payments/payment.model.js"
import { ServiceModel } from "../services/service.model.js"

import {
  ShopModel,
  shopNameKey,
  type Shop,
  type ShopDocument,
} from "./shop.model.js"
import type {
  CreateShopInput,
  ListShopsQuery,
  SetShopStatusInput,
  UpdateShopInput,
} from "./shop.schemas.js"

export interface PublicShopLogin {
  id: string
  username: string
  email: string
  name: string
}

export interface PublicShop {
  id: string
  name: string
  address: string
  phone: string
  logoUrl: string | null
  isActive: boolean
  login: PublicShopLogin | null
  plan: 'trial' | 'monthly' | 'six-months' | 'one-year' | 'lifetime' | null
  planStartedAt: string | null
  planExpiresAt: string | null
  memberSinceDays: number
  createdAt: string
  updatedAt: string
}

export interface ShopListResult {
  items: PublicShop[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  counts: {
    all: number
    active: number
    inactive: number
  }
}

export interface ShopOverview {
  totals: {
    shops: number
    activeShops: number
    inactiveShops: number
    admins: number
    staff: number
  }
  recentShops: PublicShop[]
}

type LeanShop = Shop & { _id: Types.ObjectId }

interface LeanUser {
  _id: Types.ObjectId
  username: string
  email: string
  name: string
  role: "admin" | "staff"
  shop: Types.ObjectId | null
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function requireObjectId(id: string) {
  if (!Types.ObjectId.isValid(id)) {
    throw ApiError.notFound("Shop not found.")
  }

  return new Types.ObjectId(id)
}

function toPublicShop(shop: LeanShop, owner: LeanUser | null): PublicShop {
  const now = Date.now()
  const createdMs = shop.createdAt.getTime()
  const memberSinceDays = Math.floor((now - createdMs) / (24 * 60 * 60 * 1000))

  return {
    id: shop._id.toString(),
    name: shop.name,
    address: shop.address,
    phone: shop.phone,
    logoUrl: shop.logoUrl ?? null,
    isActive: shop.isActive,
    login: owner
      ? {
          id: owner._id.toString(),
          username: owner.username,
          email: owner.email,
          name: owner.name,
        }
      : null,
    plan: shop.plan ?? (shop.trialEndsAt ? "trial" : null),
    planStartedAt:
      shop.planStartedAt?.toISOString() ??
      (shop.trialEndsAt ? shop.createdAt.toISOString() : null),
    planExpiresAt:
      shop.planExpiresAt?.toISOString() ??
      (shop.trialEndsAt ? shop.trialEndsAt.toISOString() : null),
    memberSinceDays,
    createdAt: shop.createdAt.toISOString(),
    updatedAt: shop.updatedAt.toISOString(),
  }
}

async function findOwnerMap(shopIds: Types.ObjectId[]) {
  if (shopIds.length === 0) return new Map<string, LeanUser>()

  const users = await UserModel.find({ shop: { $in: shopIds } })
    .select("username email name role shop")
    .lean<LeanUser[]>()

  const owners = new Map<string, LeanUser>()

  for (const user of users) {
    if (!user.shop) continue

    const key = user.shop.toString()
    const current = owners.get(key)

    if (!current || (user.role === "admin" && current.role !== "admin")) {
      owners.set(key, user)
    }
  }

  return owners
}

async function buildSearchFilter(
  term: string | undefined,
): Promise<QueryFilter<Shop>> {
  const terms = term?.trim().split(/\s+/).filter(Boolean) ?? []

  if (terms.length === 0) return {}

  // Each term must match somewhere in the shop (name, address, phone) or in one
  // of its users. The top-bar and toolbar searches are joined with a space, so
  // splitting terms keeps both controls composable instead of looking for the
  // literal combined string.
  const perTermShopIds = await Promise.all(
    terms.map(async (value) => {
      const pattern = new RegExp(escapeRegex(value), "i")
      const matchingUsers = await UserModel.find({
        $or: [{ username: pattern }, { email: pattern }],
      })
        .select("shop")
        .lean<Array<{ shop: Types.ObjectId | null }>>()

      return [
        ...new Set(
          matchingUsers
            .map((user) => user.shop?.toString())
            .filter((id): id is string => Boolean(id)),
        ),
      ].map((id) => new Types.ObjectId(id))
    }),
  )

  return {
    $and: terms.map((value, index) => {
      const pattern = new RegExp(escapeRegex(value), "i")
      const shopIds = perTermShopIds[index] ?? []

      return {
        $or: [
          { name: pattern },
          { address: pattern },
          { phone: pattern },
          ...(shopIds.length > 0 ? [{ _id: { $in: shopIds } }] : []),
        ],
      }
    }),
  }
}

export async function listShops(
  input: ListShopsQuery,
): Promise<ShopListResult> {
  const searchFilter = await buildSearchFilter(input.q)
  const statusFilter: QueryFilter<Shop> =
    input.status === "active"
      ? { isActive: true }
      : input.status === "inactive"
        ? { isActive: false }
        : {}

  const listFilter: QueryFilter<Shop> = { ...searchFilter, ...statusFilter }
  const total = await ShopModel.countDocuments(listFilter)
  const totalPages = Math.max(1, Math.ceil(total / input.pageSize))
  const page = Math.min(Math.max(input.page, 1), totalPages)

  const [documents, countRows] = await Promise.all([
    ShopModel.find(listFilter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * input.pageSize)
      .limit(input.pageSize)
      .lean<LeanShop[]>(),
    ShopModel.aggregate<{ _id: boolean; count: number }>([
      { $match: searchFilter },
      { $group: { _id: "$isActive", count: { $sum: 1 } } },
    ]),
  ])

  const owners = await findOwnerMap(documents.map((shop) => shop._id))
  const counts = { all: 0, active: 0, inactive: 0 }

  for (const row of countRows) {
    counts.all += row.count
    if (row._id) counts.active = row.count
    else counts.inactive = row.count
  }

  return {
    items: documents.map((shop) =>
      toPublicShop(shop, owners.get(shop._id.toString()) ?? null),
    ),
    page,
    pageSize: input.pageSize,
    total,
    totalPages,
    counts,
  }
}

export async function createShop(input: CreateShopInput): Promise<PublicShop> {
  const name = input.name.trim()
  const nameKey = shopNameKey(name)
  const username = input.username.trim().toLowerCase()
  const email = input.email.trim().toLowerCase()

  const [existingShop, existingUser] = await Promise.all([
    ShopModel.findOne({ nameKey }).select("_id").lean(),
    UserModel.findOne({ $or: [{ username }, { email }] })
      .select("_id")
      .lean(),
  ])

  if (existingShop) {
    throw ApiError.conflict("A shop with this name already exists.")
  }

  if (existingUser) {
    throw ApiError.conflict(
      "A user with this username or email already exists.",
    )
  }

  const passwordHash = await hashPassword(input.password)
  const shop = await ShopModel.create({
    name,
    nameKey,
    address: input.address,
    phone: input.phone,
    logoUrl: input.logoUrl ?? null,
    logoPublicId: input.logoPublicId ?? null,
    isActive: true,
  })

  try {
    const owner = await UserModel.create({
      username,
      email,
      name,
      passwordHash,
      role: "admin",
      isActive: true,
      shop: shop._id,
    })

    return toPublicShop(
      shop.toObject() as LeanShop,
      owner.toObject() as LeanUser,
    )
  } catch (error) {
    // Do not leave an orphan shop behind if the login could not be created.
    await ShopModel.deleteOne({ _id: shop._id })
    throw error
  }
}

export async function updateShop(
  id: string,
  input: UpdateShopInput,
): Promise<PublicShop> {
  const shop = await ShopModel.findById(requireObjectId(id))

  if (!shop) {
    throw ApiError.notFound("Shop not found.")
  }

  const owner = await UserModel.findOne({
    shop: shop._id,
    role: "admin",
  })

  if (!owner && (input.username || input.email || input.password)) {
    throw ApiError.conflict("This shop does not have a login account.")
  }

  if (input.name) {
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

    shop.name = input.name.trim()
    shop.nameKey = nameKey
  }

  const previousLogoPublicId = shop.logoPublicId
  if (input.address !== undefined) shop.address = input.address
  if (input.phone !== undefined) shop.phone = input.phone

  if (input.logoUrl !== undefined) {
    shop.logoUrl = input.logoUrl || null
    if (!shop.logoUrl) shop.logoPublicId = null
  }

  if (input.logoPublicId !== undefined) {
    shop.logoPublicId = input.logoPublicId || null
  }

  let updatedOwner: LeanUser | null = owner
    ? (owner.toObject() as LeanUser)
    : null
  const userUpdate: Partial<LeanUser> = {}
  let passwordChanged = false

  if (owner) {
    if (input.username) {
      const username = input.username.trim().toLowerCase()
      const duplicate = await UserModel.findOne({
        username,
        _id: { $ne: owner._id },
      })
        .select("_id")
        .lean()

      if (duplicate) {
        throw ApiError.conflict("This username is already in use.")
      }

      userUpdate.username = username
    }

    if (input.email) {
      const email = input.email.trim().toLowerCase()
      const duplicate = await UserModel.findOne({
        email,
        _id: { $ne: owner._id },
      })
        .select("_id")
        .lean()

      if (duplicate) {
        throw ApiError.conflict("This email address is already in use.")
      }

      userUpdate.email = email
    }

    if (input.name) {
      userUpdate.name = input.name.trim()
    }

    if (input.password) {
      const passwordHash = await hashPassword(input.password)
      ;(userUpdate as { passwordHash?: string }).passwordHash = passwordHash
      passwordChanged = true
    }
  }

  await shop.save()

  if (
    previousLogoPublicId &&
    previousLogoPublicId !== shop.logoPublicId
  ) {
    await deleteCloudinaryImage(previousLogoPublicId)
  }

  if (owner && Object.keys(userUpdate).length > 0) {
    updatedOwner = await UserModel.findByIdAndUpdate(
      owner._id,
      { $set: userUpdate },
      { new: true, runValidators: true },
    ).lean<LeanUser | null>()

    if (passwordChanged) {
      await SessionModel.deleteMany({ user: owner._id })
    }
  }

  return toPublicShop(shop.toObject() as LeanShop, updatedOwner)
}

export async function setShopActive(
  id: string,
  input: SetShopStatusInput,
): Promise<PublicShop> {
  const shop = await ShopModel.findById(requireObjectId(id))

  if (!shop) {
    throw ApiError.notFound("Shop not found.")
  }

  shop.isActive = input.isActive
  await shop.save()

  const users = await UserModel.find({ shop: shop._id })
    .select("_id")
    .lean<Array<{ _id: Types.ObjectId }>>()

  await Promise.all([
    UserModel.updateMany(
      { shop: shop._id },
      { $set: { isActive: input.isActive } },
    ),
    users.length > 0
      ? SessionModel.deleteMany({
          user: { $in: users.map((user) => user._id) },
        })
      : Promise.resolve(),
  ])

  const owners = await findOwnerMap([shop._id])

  return toPublicShop(
    shop.toObject() as LeanShop,
    owners.get(shop._id.toString()) ?? null,
  )
}

export async function deleteShop(id: string) {
  const shop = await ShopModel.findById(requireObjectId(id))

  if (!shop) {
    throw ApiError.notFound("Shop not found.")
  }

  const users = await UserModel.find({ shop: shop._id })
    .select("_id")
    .lean<Array<{ _id: Types.ObjectId }>>()
  const userIds = users.map((user) => user._id)

  await Promise.all([
    InvoiceModel.deleteMany({ shop: shop._id }),
    PaymentModel.deleteMany({ shop: shop._id }),
    ServiceModel.deleteMany({ shop: shop._id }),
    userIds.length > 0
      ? SessionModel.deleteMany({ user: { $in: userIds } })
      : Promise.resolve(),
    UserModel.deleteMany({ shop: shop._id }),
  ])

  await ShopModel.deleteOne({ _id: shop._id })

  if (shop.logoPublicId) {
    await deleteCloudinaryImage(shop.logoPublicId)
  }

  return {
    id: shop._id.toString(),
    name: shop.name,
  }
}

export async function getShopOverview(): Promise<ShopOverview> {
  const [shopRows, userRows, recentDocuments] = await Promise.all([
    ShopModel.aggregate<{ _id: boolean; count: number }>([
      { $group: { _id: "$isActive", count: { $sum: 1 } } },
    ]),
    // Platform health only: never expose shop billing totals to the platform
    // console. Account counts are enough to show adoption at a glance.
    UserModel.aggregate<{ _id: "admin" | "staff"; count: number }>([
      { $match: { shop: { $ne: null } } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]),
    ShopModel.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .lean<LeanShop[]>(),
  ])

  const owners = await findOwnerMap(
    recentDocuments.map((shop) => shop._id),
  )
  const shops = shopRows.reduce((sum, row) => sum + row.count, 0)
  const activeShops = shopRows.find((row) => row._id === true)?.count ?? 0
  const inactiveShops = shopRows.find((row) => row._id === false)?.count ?? 0
  const admins = userRows.find((row) => row._id === "admin")?.count ?? 0
  const staff = userRows.find((row) => row._id === "staff")?.count ?? 0

  return {
    totals: {
      shops,
      activeShops,
      inactiveShops,
      admins,
      staff,
    },
    recentShops: recentDocuments.map((shop) =>
      toPublicShop(shop, owners.get(shop._id.toString()) ?? null),
    ),
  }
}

export type PlanType = 'trial' | 'monthly' | 'six-months' | 'one-year' | 'lifetime'

const PLAN_DURATION_DAYS: Record<PlanType, number | null> = {
  trial: 7,
  monthly: 30,
  'six-months': 180,
  'one-year': 365,
  lifetime: null,
}

async function applyShopPlan(
  shop: ShopDocument,
  plan: PlanType,
  startedAt: Date = new Date(),
): Promise<void> {
  const durationDays = PLAN_DURATION_DAYS[plan]

  shop.plan = plan
  shop.planStartedAt = startedAt

  if (durationDays === null) {
    shop.planExpiresAt = null
    // Also clear the trial expiry so it won't conflict
    shop.trialEndsAt = null
  } else {
    const expiresAt = new Date(
      startedAt.getTime() + durationDays * 24 * 60 * 60 * 1000,
    )
    shop.planExpiresAt = expiresAt
    // Keep trialEndsAt in sync for backward compat
    if (plan === 'trial') {
      shop.trialEndsAt = expiresAt
    } else {
      // When upgrading from trial, clear the trial date so it no longer blocks
      shop.trialEndsAt = null
    }
  }

  await shop.save()
}

export async function activateShopPlan(
  id: string,
  plan: PlanType,
  startedAt?: Date,
): Promise<void> {
  const shop = await ShopModel.findById(requireObjectId(id))
  if (!shop) throw ApiError.notFound("Shop not found.")

  await applyShopPlan(shop, plan, startedAt)
}

export async function setShopPlan(
  id: string,
  plan: PlanType,
): Promise<PublicShop> {
  const shop = await ShopModel.findById(requireObjectId(id))
  if (!shop) throw ApiError.notFound("Shop not found.")

  await applyShopPlan(shop, plan)

  const owners = await findOwnerMap([shop._id])
  return toPublicShop(
    shop.toObject() as LeanShop,
    owners.get(shop._id.toString()) ?? null,
  )
}
