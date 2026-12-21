import { Types, type QueryFilter } from "mongoose"

import { ApiError } from "../../lib/api-error.js"

import {
  ServiceModel,
  type ServiceCategory,
  type ServiceItem,
} from "./service.model.js"
import type {
  CreateServiceInput,
  ListServicesQuery,
  UpdateServiceInput,
} from "./service.schemas.js"

export interface PublicService {
  id: string
  name: string
  description: string
  category: ServiceCategory
  type: ServiceItem["type"]
  unitPrice: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface ServiceListResult {
  items: PublicService[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  counts: {
    all: number
    services: number
    toner: number
    items: number
  }
}

const GROUP_CATEGORIES: Partial<Record<ListServicesQuery["group"], ServiceCategory[]>> =
  {
    services: ["Service", "Service Charges"],
    toner: ["Toner Refilling"],
    items: ["New Item"],
  }

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function buildSearchFilter(q: string | undefined): QueryFilter<ServiceItem> {
  const term = q?.trim()

  if (!term) return {}

  const pattern = new RegExp(escapeRegex(term), "i")

  return {
    $or: [
      { name: pattern },
      { description: pattern },
      { category: pattern },
      { type: pattern },
    ],
  }
}

function buildStatusFilter(
  status: ListServicesQuery["status"],
): QueryFilter<ServiceItem> {
  if (status === "active") return { isActive: true }
  if (status === "inactive") return { isActive: false }
  return {}
}

function requireObjectId(id: string) {
  if (!Types.ObjectId.isValid(id)) {
    throw ApiError.notFound("Service or item not found.")
  }

  return new Types.ObjectId(id)
}

type LeanService = ServiceItem & { _id: Types.ObjectId }

function toPublicService(service: LeanService): PublicService {
  return {
    id: service._id.toString(),
    name: service.name,
    description: service.description,
    category: service.category,
    type: service.type,
    unitPrice: service.unitPrice,
    isActive: service.isActive,
    createdAt: service.createdAt.toISOString(),
    updatedAt: service.updatedAt.toISOString(),
  }
}

async function ensureUniqueName(
  name: string,
  shopId: string,
  excludeId?: string,
) {
  const pattern = new RegExp(`^${escapeRegex(name.trim())}$`, "i")
  const existing = await ServiceModel.findOne({
    shop: new Types.ObjectId(shopId),
    name: pattern,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  })
    .select("_id")
    .lean()

  if (existing) {
    throw ApiError.conflict("A service or item with this name already exists.")
  }
}

export async function listServices(
  input: ListServicesQuery,
  shopId: string,
): Promise<ServiceListResult> {
  const shop = new Types.ObjectId(shopId)
  const searchFilter = buildSearchFilter(input.q)
  const statusFilter = buildStatusFilter(input.status)
  const groupCategories = GROUP_CATEGORIES[input.group]

  const listFilter: QueryFilter<ServiceItem> = {
    shop,
    ...searchFilter,
    ...statusFilter,
  }

  if (groupCategories) {
    listFilter.category = { $in: groupCategories }
  }

  const total = await ServiceModel.countDocuments(listFilter)
  const totalPages = Math.max(1, Math.ceil(total / input.pageSize))
  const page = Math.min(Math.max(input.page, 1), totalPages)

  const [documents, countRows] = await Promise.all([
    ServiceModel.find(listFilter)
      .sort({ sortOrder: 1, name: 1 })
      .skip((page - 1) * input.pageSize)
      .limit(input.pageSize)
      .lean<LeanService[]>(),
    ServiceModel.aggregate<{ _id: ServiceCategory; count: number }>([
      // Tab counts respect the search and status filter, but not the active tab.
      { $match: { shop, ...searchFilter, ...statusFilter } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ])

  const byCategory = new Map(countRows.map((row) => [row._id, row.count]))

  return {
    items: documents.map(toPublicService),
    page,
    pageSize: input.pageSize,
    total,
    totalPages,
    counts: {
      all: countRows.reduce((sum, row) => sum + row.count, 0),
      services:
        (byCategory.get("Service") ?? 0) +
        (byCategory.get("Service Charges") ?? 0),
      toner: byCategory.get("Toner Refilling") ?? 0,
      items: byCategory.get("New Item") ?? 0,
    },
  }
}

export async function getService(
  id: string,
  shopId: string,
): Promise<PublicService> {
  const document = await ServiceModel.findOne({
    _id: requireObjectId(id),
    shop: new Types.ObjectId(shopId),
  }).lean<LeanService | null>()

  if (!document) {
    throw ApiError.notFound("Service or item not found.")
  }

  return toPublicService(document)
}

export async function createService(
  input: CreateServiceInput,
  shopId: string,
): Promise<PublicService> {
  await ensureUniqueName(input.name, shopId)

  const shop = new Types.ObjectId(shopId)
  const last = await ServiceModel.findOne({ shop })
    .sort({ sortOrder: -1 })
    .select("sortOrder")
    .lean<{ sortOrder: number } | null>()

  const document = await ServiceModel.create({
    ...input,
    shop,
    sortOrder: (last?.sortOrder ?? 0) + 1,
  })

  return toPublicService(document.toObject() as LeanService)
}

export async function deleteService(
  id: string,
  shopId: string,
): Promise<PublicService> {
  const document = await ServiceModel.findOneAndDelete({
    _id: requireObjectId(id),
    shop: new Types.ObjectId(shopId),
  })

  if (!document) {
    throw ApiError.notFound("Service or item not found.")
  }

  return toPublicService(document.toObject() as LeanService)
}

export async function updateService(
  id: string,
  input: UpdateServiceInput,
  shopId: string,
): Promise<PublicService> {
  const objectId = requireObjectId(id)
  const shop = new Types.ObjectId(shopId)

  if (input.name) {
    await ensureUniqueName(input.name, shopId, id)
  }

  const document = await ServiceModel.findOneAndUpdate(
    { _id: objectId, shop },
    { $set: input },
    { new: true, runValidators: true },
  )

  if (!document) {
    throw ApiError.notFound("Service or item not found.")
  }

  return toPublicService(document.toObject() as LeanService)
}
