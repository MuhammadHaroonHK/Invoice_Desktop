import type { PublicUser } from "../auth/auth.types.js"
import type {
  SupportConversationKind,
  SupportConversationStatus,
  SupportSenderType,
  SupportTopic,
} from "./conversation.model.js"

/**
 * Identity resolved from the `pf_chat` cookie. Visitors are stored in the
 * users collection with role "visitor", so this shape mirrors their profile.
 */
export interface SupportVisitor {
  id: string
  email: string
  name: string
  phone: string
}

export interface SupportParticipant {
  user?: PublicUser
  visitor?: SupportVisitor
}

export interface SupportVisitorDto {
  id: string
  email: string
  phone: string
}

export interface SupportMessageDto {
  id: string
  senderType: SupportSenderType
  senderName: string
  body: string
  visibility: "public" | "internal"
  createdAt: string
}

export interface SupportConversationDto {
  id: string
  kind: SupportConversationKind
  status: SupportConversationStatus
  topic: SupportTopic
  visitorName: string
  visitorEmail: string
  visitorPhone: string
  shopName: string
  sourcePage: string
  referrer: string
  lastSeenAt: string
  lastMessageAt: string
  lastMessageBy: SupportSenderType
  lastMessagePreview: string
  unreadForAdmin: number
  unreadForVisitor: number
  createdAt: string
  closedAt: string | null
}

export interface SupportThreadDto {
  conversation: SupportConversationDto
  messages: SupportMessageDto[]
}

/** The current thread plus any visitor identity resolved from the cookie. */
export interface SupportCurrentResult {
  thread: SupportThreadDto | null
  visitor: SupportVisitorDto | null
}

export interface SupportIdentityResult {
  visitor: SupportVisitorDto
  thread: SupportThreadDto | null
  browserToken: string
}

export interface SupportInboxResult {
  items: SupportConversationDto[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  counts: {
    all: number
    open: number
    closed: number
    unread: number
  }
}

export interface SupportConfigDto {
  welcomeMessage: string
  replyExpectation: string
  emailRequired: boolean
  topics: Array<{ value: SupportTopic; label: string }>
}
