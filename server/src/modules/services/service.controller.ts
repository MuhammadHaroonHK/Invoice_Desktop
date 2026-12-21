import type { RequestHandler } from "express"

import { ApiError } from "../../lib/api-error.js"

import {
  createServiceSchema,
  listServicesQuerySchema,
  updateServiceSchema,
} from "./service.schemas.js"
import {
  createService,
  deleteService,
  getService,
  listServices,
  updateService,
} from "./service.service.js"

function paramId(value: string | string[] | undefined) {
  if (typeof value === "string" && value.trim().length > 0) return value

  throw ApiError.badRequest("Service id is required.")
}

function currentShopId(req: { user?: { shopId: string | null } }) {
  if (!req.user?.shopId) {
    throw ApiError.forbidden("This area is only available to shop accounts.")
  }

  return req.user.shopId
}

export const listServicesHandler: RequestHandler = async (req, res) => {
  const query = listServicesQuerySchema.parse(req.query)
  const result = await listServices(query, currentShopId(req))

  res.json(result)
}

export const getServiceHandler: RequestHandler = async (req, res) => {
  res.json({
    service: await getService(paramId(req.params.id), currentShopId(req)),
  })
}

export const createServiceHandler: RequestHandler = async (req, res) => {
  const input = createServiceSchema.parse(req.body)

  res
    .status(201)
    .json({ service: await createService(input, currentShopId(req)) })
}

export const updateServiceHandler: RequestHandler = async (req, res) => {
  const input = updateServiceSchema.parse(req.body)

  res.json({
    service: await updateService(
      paramId(req.params.id),
      input,
      currentShopId(req),
    ),
  })
}

export const deleteServiceHandler: RequestHandler = async (req, res) => {
  res.json({
    service: await deleteService(paramId(req.params.id), currentShopId(req)),
  })
}
