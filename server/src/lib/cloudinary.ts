import { createHash } from "node:crypto"

import { env } from "../config/env.js"
import { ApiError } from "./api-error.js"

const MAX_IMAGE_BYTES = 2.5 * 1024 * 1024

export interface UploadedImage {
  url: string
  publicId: string
  width: number
  height: number
}

interface CloudinaryUploadResponse {
  secure_url?: string
  public_id?: string
  width?: number
  height?: number
  error?: { message?: string }
}

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName &&
      env.cloudinary.apiKey &&
      env.cloudinary.apiSecret,
  )
}

export function isCloudinaryUrl(value: string) {
  try {
    const url = new URL(value)
    return (
      url.protocol === "https:" &&
      (url.hostname === "res.cloudinary.com" ||
        url.hostname.endsWith(".cloudinary.com"))
    )
  } catch {
    return false
  }
}

/**
 * Cloudinary can deliver any uploaded image as a JPEG. The dependency-free PDF
 * writer embeds JPEG streams directly, so the invoice PDF uses this variant.
 */
export function cloudinaryJpegUrl(value: string, size = 240) {
  if (!isCloudinaryUrl(value) || !value.includes("/upload/")) return value

  return value.replace(
    "/upload/",
    `/upload/f_jpg,w_${size},h_${size},c_fit/`,
  )
}

function signature(params: Record<string, string>, secret: string) {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&")

  return createHash("sha1").update(`${payload}${secret}`).digest("hex")
}

function parseDataUrl(dataUrl: string) {
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=\s]+)$/.exec(
    dataUrl,
  )

  if (!match) {
    throw ApiError.badRequest(
      "Choose a PNG, JPEG or WebP image to upload.",
    )
  }

  const bytes = Buffer.from(match[2] ?? "", "base64")

  if (bytes.length === 0) {
    throw ApiError.badRequest("The selected image is empty.")
  }

  if (bytes.length > MAX_IMAGE_BYTES) {
    throw ApiError.unprocessable(
      "The image is too large. Choose an image under 2.5 MB.",
    )
  }

  return bytes
}

export async function uploadImage(
  dataUrl: string,
  folder: string,
): Promise<UploadedImage> {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      "Image uploads are not configured yet. Add the CLOUDINARY_* variables to the server .env file.",
      503,
      { code: "CLOUDINARY_NOT_CONFIGURED" },
    )
  }

  parseDataUrl(dataUrl)

  const timestamp = Math.floor(Date.now() / 1000).toString()
  const safeFolder = folder.replace(/^\/+|\/+$/g, "")
  const signedParams = { folder: safeFolder, timestamp }
  const form = new FormData()

  form.append("file", dataUrl)
  form.append("api_key", env.cloudinary.apiKey ?? "")
  form.append("timestamp", timestamp)
  form.append("folder", safeFolder)
  form.append("signature", signature(signedParams, env.cloudinary.apiSecret ?? ""))

  let response: Response

  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/image/upload`,
      { method: "POST", body: form },
    )
  } catch (error) {
    throw new ApiError("Could not reach Cloudinary. Please try again.", 502, {
      code: "CLOUDINARY_UNAVAILABLE",
      cause: error,
    })
  }

  const payload = (await response.json().catch(() => null)) as
    | CloudinaryUploadResponse
    | null

  if (!response.ok || !payload?.secure_url || !payload.public_id) {
    throw new ApiError(
      payload?.error?.message ?? "Cloudinary could not process this image.",
      502,
      { code: "CLOUDINARY_UPLOAD_FAILED" },
    )
  }

  return {
    url: payload.secure_url,
    publicId: payload.public_id,
    width: payload.width ?? 0,
    height: payload.height ?? 0,
  }
}

/** Best-effort cleanup so replacing a logo does not leave orphaned assets. */
export async function deleteCloudinaryImage(publicId: string | null | undefined) {
  if (!publicId || !isCloudinaryConfigured()) return

  const timestamp = Math.floor(Date.now() / 1000).toString()
  const signedParams = { public_id: publicId, timestamp }
  const body = new URLSearchParams({
    ...signedParams,
    api_key: env.cloudinary.apiKey ?? "",
    signature: signature(signedParams, env.cloudinary.apiSecret ?? ""),
  })

  try {
    await fetch(
      `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/image/destroy`,
      { method: "POST", body },
    )
  } catch {
    // The settings update already succeeded; an orphaned asset is harmless.
  }
}
