import { z } from "zod"

export const uploadImageSchema = z
  .object({
    dataUrl: z
      .string()
      .min(1, "Choose an image to upload.")
      .max(6_000_000, "The selected image is too large."),
  })
  .strict()

export type UploadImageInput = z.infer<typeof uploadImageSchema>
