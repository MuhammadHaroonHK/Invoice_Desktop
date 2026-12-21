import type { RequestHandler } from "express"

import { env } from "../../config/env.js"
import { ApiError } from "../../lib/api-error.js"
import { uploadImage } from "../../lib/cloudinary.js"

import { uploadImageSchema } from "./upload.schemas.js"

function uploadFolder(shopId: string | null) {
  return shopId
    ? `${env.cloudinary.folder}/shops/${shopId}`
    : `${env.cloudinary.folder}/platform`
}

export const uploadImageHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required.")
  }

  const input = uploadImageSchema.parse(req.body)
  const image = await uploadImage(input.dataUrl, uploadFolder(req.user.shopId))

  res.status(201).json({ image })
}
