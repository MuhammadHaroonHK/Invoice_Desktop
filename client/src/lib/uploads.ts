import { z } from "zod"

import { http } from "@/lib/http"

const uploadedImageSchema = z.object({
  url: z.string(),
  publicId: z.string(),
  width: z.number(),
  height: z.number(),
})

export type UploadedImage = z.infer<typeof uploadedImageSchema>

export async function uploadImageRequest(
  dataUrl: string,
): Promise<UploadedImage> {
  const payload = await http.post<{ image: unknown }>("/uploads/image", {
    dataUrl,
  })

  return uploadedImageSchema.parse(payload.image)
}
