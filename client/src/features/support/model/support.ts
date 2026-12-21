import { z } from "zod"

export const supportTopicSchema = z.enum([
  "trial",
  "pricing",
  "demo",
  "technical",
  "other",
])

export type SupportTopic = z.infer<typeof supportTopicSchema>

export const supportSenderTypeSchema = z.enum([
  "guest",
  "user",
  "admin",
  "system",
])

export const supportMessageSchema = z.object({
  id: z.string(),
  senderType: supportSenderTypeSchema,
  senderName: z.string(),
  body: z.string(),
  visibility: z.enum(["public", "internal"]),
  createdAt: z.string(),
})

export type SupportMessage = z.infer<typeof supportMessageSchema>

export const supportConversationSchema = z.object({
  id: z.string(),
  kind: z.enum(["guest", "account"]),
  status: z.enum(["open", "closed"]),
  topic: supportTopicSchema,
  visitorName: z.string(),
  visitorEmail: z.string(),
  visitorPhone: z.string(),
  shopName: z.string(),
  sourcePage: z.string(),
  referrer: z.string(),
  lastSeenAt: z.string(),
  lastMessageAt: z.string(),
  lastMessageBy: supportSenderTypeSchema,
  lastMessagePreview: z.string(),
  unreadForAdmin: z.number(),
  unreadForVisitor: z.number(),
  createdAt: z.string(),
  closedAt: z.string().nullable(),
})

export type SupportConversation = z.infer<typeof supportConversationSchema>

export const supportThreadSchema = z.object({
  conversation: supportConversationSchema,
  messages: z.array(supportMessageSchema),
})

export type SupportThread = z.infer<typeof supportThreadSchema>

export const supportVisitorSchema = z.object({
  id: z.string(),
  email: z.string(),
  phone: z.string(),
})

export type SupportVisitor = z.infer<typeof supportVisitorSchema>

/**
 * The current chat state. `visitor` is non-null when the browser already has a
 * visitor identity cookie, even if no conversation has been started yet.
 */
export const supportCurrentStateSchema = z.object({
  thread: supportThreadSchema.nullable(),
  visitor: supportVisitorSchema.nullable(),
})

export type SupportCurrentState = z.infer<typeof supportCurrentStateSchema>

export const emptySupportCurrentState: SupportCurrentState = {
  thread: null,
  visitor: null,
}

export const supportIdentityResultSchema = z.object({
  visitor: supportVisitorSchema,
  thread: supportThreadSchema.nullable(),
})

export type SupportIdentityResult = z.infer<
  typeof supportIdentityResultSchema
>

export const supportConfigSchema = z.object({
  welcomeMessage: z.string(),
  replyExpectation: z.string(),
  emailRequired: z.boolean(),
  topics: z.array(
    z.object({
      value: supportTopicSchema,
      label: z.string(),
    }),
  ),
})

export type SupportConfig = z.infer<typeof supportConfigSchema>

export const fallbackSupportConfig: SupportConfig = {
  welcomeMessage: "Hi! How can we help you today?",
  replyExpectation: "Send us a message and our team will reply here.",
  emailRequired: true,
  topics: [
    { value: "trial", label: "Free trial" },
    { value: "pricing", label: "Pricing & plans" },
    { value: "demo", label: "Book a demo" },
    { value: "technical", label: "Technical help" },
    { value: "other", label: "Something else" },
  ],
}

export const supportInboxResultSchema = z.object({
  items: z.array(supportConversationSchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
  counts: z.object({
    all: z.number(),
    open: z.number(),
    closed: z.number(),
    unread: z.number(),
  }),
})

export type SupportInboxResult = z.infer<typeof supportInboxResultSchema>

export const supportIdentityFormSchema = z.object({
  email: z.email("Enter a valid email address.").max(254),
  phone: z.string().trim().max(40, "Phone number is too long."),
})

export type SupportIdentityFormValues = z.infer<
  typeof supportIdentityFormSchema
>

export const supportTopicLabels: Record<SupportTopic, string> = {
  trial: "Free trial",
  pricing: "Pricing & plans",
  demo: "Book a demo",
  technical: "Technical help",
  other: "Something else",
}

export interface CreateSupportConversationInput {
  message: string
  topic?: SupportTopic
  sourcePage?: string
  referrer?: string
}

export function isInternalMessage(message: SupportMessage) {
  return message.visibility === "internal"
}

export function isAdminMessage(message: SupportMessage) {
  return message.senderType === "admin"
}
