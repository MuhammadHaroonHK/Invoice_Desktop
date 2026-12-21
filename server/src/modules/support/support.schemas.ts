import { z } from "zod"

const topic = z
  .enum(["trial", "pricing", "demo", "technical", "other"])
  .default("other")

const phone = z
  .string()
  .trim()
  .max(40, "Phone number is too long.")
  .optional()
  .default("")

export const identifyVisitorSchema = z
  .object({
    email: z.email("Enter a valid email address.").max(254),
    phone,
  })
  .strict()

export type IdentifyVisitorInput = z.infer<typeof identifyVisitorSchema>

export const createConversationSchema = z
  .object({
    message: z
      .string()
      .trim()
      .min(1, "Write a message.")
      .max(2000, "Keep your message under 2,000 characters."),
    topic,
    sourcePage: z.string().trim().max(2048).optional().default(""),
    referrer: z.string().trim().max(2048).optional().default(""),
  })
  .strict()

export type CreateConversationInput = z.infer<
  typeof createConversationSchema
>

export const sendMessageSchema = z
  .object({
    body: z
      .string()
      .trim()
      .min(1, "Write a message.")
      .max(2000, "Keep your message under 2,000 characters."),
  })
  .strict()

export type SendMessageInput = z.infer<typeof sendMessageSchema>

export const adminReplySchema = z
  .object({
    body: z
      .string()
      .trim()
      .min(1, "Write a reply.")
      .max(2000, "Keep your reply under 2,000 characters."),
    visibility: z.enum(["public", "internal"]).default("public"),
  })
  .strict()

export type AdminReplyInput = z.infer<typeof adminReplySchema>

export const updateConversationSchema = z
  .object({
    status: z.enum(["open", "closed"]),
  })
  .strict()

export type UpdateConversationInput = z.infer<
  typeof updateConversationSchema
>

export const listConversationsQuerySchema = z
  .object({
    status: z.enum(["open", "closed", "all"]).default("open"),
    unread: z.enum(["true", "false"]).optional(),
    q: z.string().trim().max(160).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict()

export type ListConversationsQuery = z.infer<
  typeof listConversationsQuerySchema
>
