import { createHash, randomBytes } from "node:crypto"

import { Types } from "mongoose"

import { env } from "../../config/env.js"
import { ApiError } from "../../lib/api-error.js"
import { hashToken } from "../../lib/token.js"
import type { PublicUser } from "../auth/auth.types.js"
import { UserModel, type UserDocument } from "../auth/user.model.js"
import { ShopModel } from "../shops/shop.model.js"

import {
  SupportConversationModel,
  type SupportConversationDocument,
  type SupportSenderType,
} from "./conversation.model.js"
import {
  SupportMessageModel,
  type SupportMessageDocument,
} from "./message.model.js"
import { SupportVisitorSessionModel } from "./visitor-session.model.js"
import type {
  AdminReplyInput,
  CreateConversationInput,
  IdentifyVisitorInput,
  ListConversationsQuery,
  SendMessageInput,
  UpdateConversationInput,
} from "./support.schemas.js"
import type {
  SupportConfigDto,
  SupportConversationDto,
  SupportCurrentResult,
  SupportIdentityResult,
  SupportInboxResult,
  SupportMessageDto,
  SupportParticipant,
  SupportThreadDto,
  SupportVisitor,
  SupportVisitorDto,
} from "./support.types.js"

const DAY_MS = 24 * 60 * 60 * 1000
const VISITOR_TOKEN_DAYS = 30
const INACTIVE_CLOSE_DAYS = 30
const INACTIVE_SWEEP_INTERVAL_MS = 60 * 60 * 1000
const MAX_STORED_MESSAGES = 500

let lastInactiveSweep = 0

const TOPICS: SupportConfigDto["topics"] = [
  { value: "trial", label: "Free trial" },
  { value: "pricing", label: "Pricing & plans" },
  { value: "demo", label: "Book a demo" },
  { value: "technical", label: "Technical help" },
  { value: "other", label: "Something else" },
]

export interface SupportRequestContext {
  ip?: string
  userAgent?: string
}

interface ParticipantIdentity {
  userId: string
  name: string
  email: string
  phone: string
  shopId: string | null
  shopName: string
  kind: "guest" | "account"
  senderType: SupportSenderType
}

function hashIp(ip: string | undefined) {
  if (!ip) return ""
  return createHash("sha256")
    .update(`${ip}:${env.jwtAccessSecret}`)
    .digest("hex")
}

function preview(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, 200)
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function isDuplicateKey(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  )
}

function deriveVisitorName(email: string) {
  const local = email.split("@")[0]?.trim()

  return local ? local.slice(0, 120) : "Visitor"
}

function createVisitorUsername() {
  return `visitor_${randomBytes(10).toString("hex")}`
}

function toVisitorDto(user: UserDocument): SupportVisitorDto {
  return {
    id: user._id.toString(),
    email: user.email,
    phone: user.phone ?? "",
  }
}

function toParticipantVisitor(user: UserDocument): SupportVisitor {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    phone: user.phone ?? "",
  }
}

function resolveParticipantIdentity(
  participant: SupportParticipant,
): ParticipantIdentity | null {
  if (participant.user) {
    return {
      userId: participant.user.id,
      name: participant.user.name,
      email: participant.user.email,
      phone: "",
      shopId: participant.user.shopId,
      shopName: participant.user.shopName ?? "",
      kind: "account",
      senderType: "user",
    }
  }

  if (participant.visitor) {
    return {
      userId: participant.visitor.id,
      name: participant.visitor.name,
      email: participant.visitor.email,
      phone: participant.visitor.phone,
      shopId: null,
      shopName: "",
      kind: "guest",
      senderType: "guest",
    }
  }

  return null
}

function accountEmailError() {
  return new ApiError(
    "This email belongs to an account. Please sign in to continue.",
    409,
    { code: "EMAIL_IS_ACCOUNT" },
  )
}

/**
 * Lazy housekeeping: close conversations that have had no activity for 30
 * days. Running this from read paths avoids a background worker, which matters
 * because the API is deployed as a serverless-compatible Express app.
 */
async function closeInactiveConversations() {
  const now = Date.now()

  if (now - lastInactiveSweep < INACTIVE_SWEEP_INTERVAL_MS) return

  lastInactiveSweep = now

  await SupportConversationModel.updateMany(
    {
      status: "open",
      lastMessageAt: {
        $lt: new Date(now - INACTIVE_CLOSE_DAYS * DAY_MS),
      },
    },
    {
      $set: {
        status: "closed",
        closedAt: new Date(now),
        closedBy: null,
      },
    },
  )
}

function toMessageDto(message: SupportMessageDocument): SupportMessageDto {
  return {
    id: message._id.toString(),
    senderType: message.senderType,
    senderName: message.senderName,
    body: message.body,
    visibility: message.visibility,
    createdAt: message.createdAt.toISOString(),
  }
}

function toConversationDto(
  conversation: SupportConversationDocument,
): SupportConversationDto {
  return {
    id: conversation._id.toString(),
    kind: conversation.kind,
    status: conversation.status,
    topic: conversation.topic,
    visitorName: conversation.visitorName,
    visitorEmail: conversation.visitorEmail,
    visitorPhone: conversation.visitorPhone,
    shopName: conversation.shopName,
    sourcePage: conversation.sourcePage,
    referrer: conversation.referrer,
    lastSeenAt: conversation.lastSeenAt.toISOString(),
    lastMessageAt: conversation.lastMessageAt.toISOString(),
    lastMessageBy: conversation.lastMessageBy,
    lastMessagePreview: conversation.lastMessagePreview,
    unreadForAdmin: conversation.unreadForAdmin,
    unreadForVisitor: conversation.unreadForVisitor,
    createdAt: conversation.createdAt.toISOString(),
    closedAt: conversation.closedAt?.toISOString() ?? null,
  }
}

async function loadMessages(
  conversationId: Types.ObjectId,
  includeInternal: boolean,
) {
  const messages = await SupportMessageModel.find({
    conversation: conversationId,
    ...(includeInternal ? {} : { visibility: "public" as const }),
  })
    .sort({ createdAt: -1, _id: -1 })
    .limit(MAX_STORED_MESSAGES)

  // Keep the newest slice of a very long thread so new replies never fall off
  // the end of the page, then restore chronological order for rendering.
  return messages.reverse()
}

async function buildThread(
  conversation: SupportConversationDocument,
  includeInternal: boolean,
): Promise<SupportThreadDto> {
  const messages = await loadMessages(conversation._id, includeInternal)

  return {
    conversation: toConversationDto(conversation),
    messages: messages.map(toMessageDto),
  }
}

async function issueVisitorToken(visitorId: Types.ObjectId, userAgent?: string) {
  const token = randomBytes(32).toString("base64url")

  await SupportVisitorSessionModel.create({
    visitor: visitorId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + VISITOR_TOKEN_DAYS * DAY_MS),
    userAgent: (userAgent ?? "").slice(0, 300),
  })

  return token
}

/**
 * Resolves the HttpOnly chat cookie into a visitor profile. Returns null when
 * the token is missing, expired or no longer points at an active visitor.
 */
export async function resolveVisitorToken(
  token: string | undefined,
): Promise<SupportVisitor | null> {
  if (!token) return null

  const record = await SupportVisitorSessionModel.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  })

  if (!record) return null

  const now = Date.now()

  // Refreshing the cookie's last-used timestamp on every poll would write on
  // every few seconds. Hourly presence is enough.
  if (
    !record.lastUsedAt ||
    now - record.lastUsedAt.getTime() > 60 * 60 * 1000
  ) {
    record.lastUsedAt = new Date(now)
    await record.save()
  }

  const user = await UserModel.findById(record.visitor)

  if (!user || !user.isActive || user.role !== "visitor") return null

  return toParticipantVisitor(user)
}

async function findLatestVisitorConversation(visitorId: Types.ObjectId) {
  const open = await SupportConversationModel.findOne({
    user: visitorId,
    status: "open",
  }).sort({ lastMessageAt: -1 })

  if (open) return open

  return SupportConversationModel.findOne({ user: visitorId }).sort({
    lastMessageAt: -1,
  })
}

async function findConversationForUser(
  userId: Types.ObjectId,
  options: { requireOpen?: boolean } = {},
) {
  if (options.requireOpen) {
    return SupportConversationModel.findOne({
      user: userId,
      status: "open",
    }).sort({ lastMessageAt: -1 })
  }

  const open = await SupportConversationModel.findOne({
    user: userId,
    status: "open",
  }).sort({ lastMessageAt: -1 })

  if (open) return open

  return SupportConversationModel.findOne({ user: userId }).sort({
    lastMessageAt: -1,
  })
}

/**
 * Finds or creates the users-collection record for a chat visitor, stores the
 * optional phone number and links any legacy guest conversations that used the
 * same email. The caller receives a fresh browser token.
 */
export async function identifyVisitor(
  input: IdentifyVisitorInput,
  context: SupportRequestContext,
): Promise<SupportIdentityResult> {
  const email = input.email.trim().toLowerCase()
  const phone = input.phone?.trim() ?? ""
  let user = await UserModel.findOne({ email })

  if (user) {
    if (user.role !== "visitor") throw accountEmailError()

    let dirty = false

    if (!user.isActive) {
      user.isActive = true
      dirty = true
    }

    if (phone && user.phone !== phone) {
      user.phone = phone
      dirty = true
    }

    if (dirty) await user.save()
  } else {
    try {
      user = await UserModel.create({
        username: createVisitorUsername(),
        email,
        name: deriveVisitorName(email),
        phone,
        role: "visitor",
        shop: null,
        isActive: true,
      })
    } catch (error) {
      // Two tabs can submit the same new email at once. Re-read the winner
      // instead of failing the request.
      if (!isDuplicateKey(error)) throw error

      user = await UserModel.findOne({ email })

      if (!user || user.role !== "visitor") throw accountEmailError()

      if (phone && user.phone !== phone) {
        user.phone = phone
        await user.save()
      }
    }
  }

  const legacyPatch: Record<string, unknown> = { user: user._id }
  if (phone) legacyPatch.visitorPhone = phone

  await SupportConversationModel.updateMany(
    { visitorEmail: email, user: null },
    { $set: legacyPatch },
  )

  if (phone) {
    await SupportConversationModel.updateMany(
      { user: user._id, status: "open" },
      { $set: { visitorPhone: phone } },
    )
  }

  const browserToken = await issueVisitorToken(user._id, context.userAgent)
  const conversation = await findLatestVisitorConversation(user._id)

  return {
    visitor: toVisitorDto(user),
    thread: conversation ? await buildThread(conversation, false) : null,
    browserToken,
  }
}

async function attachAccount(
  conversation: SupportConversationDocument,
  user: PublicUser,
) {
  conversation.kind = "account"
  conversation.user = new Types.ObjectId(user.id)
  conversation.shop = user.shopId ? new Types.ObjectId(user.shopId) : null
  conversation.shopName = user.shopName ?? ""
  conversation.visitorName = user.name
  conversation.visitorEmail = user.email
  conversation.lastSeenAt = new Date()
  await conversation.save()
}

async function findParticipantConversation(
  participant: SupportParticipant,
  options: { requireOpen?: boolean } = {},
) {
  if (participant.user) {
    const accountConversation = await findConversationForUser(
      new Types.ObjectId(participant.user.id),
      options,
    )

    if (accountConversation) return accountConversation

    // A shop user may have chatted as a visitor before their account was
    // created or upgraded. Link that history instead of starting a duplicate.
    const emailConversation = await SupportConversationModel.findOne({
      visitorEmail: participant.user.email,
      ...(options.requireOpen ? { status: "open" as const } : {}),
    }).sort({ lastMessageAt: -1 })

    if (emailConversation) {
      await attachAccount(emailConversation, participant.user)
      return emailConversation
    }

    return null
  }

  if (participant.visitor) {
    return findConversationForUser(
      new Types.ObjectId(participant.visitor.id),
      options,
    )
  }

  return null
}

async function touchVisitor(
  conversation: SupportConversationDocument,
  options: { markRead?: boolean } = {},
) {
  const now = new Date()
  let dirty = false

  // Polling every few seconds should not write a presence timestamp on every
  // request. Minute-level presence is enough for the inbox.
  if (
    !conversation.lastSeenAt ||
    now.getTime() - conversation.lastSeenAt.getTime() > 5 * 60 * 1000
  ) {
    conversation.lastSeenAt = now
    dirty = true
  }

  if (options.markRead !== false && conversation.unreadForVisitor > 0) {
    conversation.unreadForVisitor = 0
    conversation.visitorLastReadAt = now
    dirty = true

    await SupportMessageModel.updateMany(
      {
        conversation: conversation._id,
        senderType: { $in: ["admin", "system"] },
        readByVisitorAt: null,
      },
      { $set: { readByVisitorAt: now } },
    )
  }

  if (dirty) {
    await conversation.save()
  }
}

async function touchAdmin(conversation: SupportConversationDocument) {
  if (conversation.unreadForAdmin === 0) return

  const now = new Date()
  conversation.unreadForAdmin = 0
  conversation.adminLastReadAt = now

  await SupportMessageModel.updateMany(
    {
      conversation: conversation._id,
      senderType: { $in: ["guest", "user"] },
      readByAdminAt: null,
    },
    { $set: { readByAdminAt: now } },
  )

  await conversation.save()
}

async function appendMessage(
  conversation: SupportConversationDocument,
  input: {
    senderType: SupportSenderType
    senderName: string
    senderUser?: string
    body: string
    visibility: "public" | "internal"
  },
) {
  const now = new Date()
  const message = await SupportMessageModel.create({
    conversation: conversation._id,
    senderType: input.senderType,
    senderUser: input.senderUser
      ? new Types.ObjectId(input.senderUser)
      : null,
    senderName: input.senderName,
    body: input.body,
    visibility: input.visibility,
  })

  if (input.visibility === "internal") {
    conversation.unreadForAdmin = 0
    conversation.adminLastReadAt = now
  } else {
    conversation.lastMessageAt = now
    conversation.lastMessageBy = input.senderType
    conversation.lastMessagePreview = preview(input.body)

    if (input.senderType === "admin") {
      conversation.unreadForVisitor += 1
      conversation.unreadForAdmin = 0
      conversation.adminLastReadAt = now
    } else {
      conversation.unreadForAdmin += 1
      conversation.unreadForVisitor = 0
      conversation.visitorLastReadAt = now
      conversation.lastSeenAt = now
    }
  }

  await conversation.save()

  return message
}

function ensureOpen(conversation: SupportConversationDocument) {
  if (conversation.status === "closed") {
    throw new ApiError(
      "This conversation is closed. Start a new conversation to continue.",
      409,
      { code: "CONVERSATION_CLOSED" },
    )
  }
}

export function getSupportConfig(): SupportConfigDto {
  return {
    welcomeMessage: "Hi! How can we help you today?",
    replyExpectation: "Send us a message and our team will reply here.",
    emailRequired: true,
    topics: TOPICS,
  }
}

export async function createConversation(
  input: CreateConversationInput,
  participant: SupportParticipant,
  context: SupportRequestContext,
): Promise<SupportThreadDto> {
  const identity = resolveParticipantIdentity(participant)

  if (!identity) {
    throw new ApiError(
      "Enter your email address to start a chat.",
      401,
      { code: "IDENTITY_REQUIRED" },
    )
  }

  const existing = await findParticipantConversation(participant, {
    requireOpen: true,
  })

  if (existing) {
    await appendMessage(existing, {
      senderType: identity.senderType,
      senderName: identity.name,
      senderUser: identity.userId,
      body: input.message,
      visibility: "public",
    })

    return buildThread(existing, false)
  }

  const now = new Date()
  const conversation = await SupportConversationModel.create({
    kind: identity.kind,
    status: "open",
    topic: input.topic,
    visitorName: identity.name,
    visitorEmail: identity.email,
    visitorPhone: identity.phone,
    sourcePage: input.sourcePage,
    referrer: input.referrer,
    ipHash: hashIp(context.ip),
    userAgent: (context.userAgent ?? "").slice(0, 300),
    lastSeenAt: now,
    user: new Types.ObjectId(identity.userId),
    shop: identity.shopId ? new Types.ObjectId(identity.shopId) : null,
    shopName: identity.shopName,
    lastMessageAt: now,
    lastMessageBy: identity.senderType,
    lastMessagePreview: preview(input.message),
    unreadForAdmin: 1,
    unreadForVisitor: 0,
    visitorLastReadAt: now,
  })

  await SupportMessageModel.create({
    conversation: conversation._id,
    senderType: identity.senderType,
    senderUser: new Types.ObjectId(identity.userId),
    senderName: identity.name,
    body: input.message,
    visibility: "public",
  })

  return buildThread(conversation, false)
}

/**
 * Current thread for the cookie or session. Visitors are identified by their
 * email-backed user record, so the same person can resume on another device.
 */
export async function getCurrentSupport(
  participant: SupportParticipant,
): Promise<SupportCurrentResult> {
  await closeInactiveConversations()

  const conversation = await findParticipantConversation(participant)

  if (conversation) {
    // Polling refreshes presence without silently consuming the visitor's
    // unread badge. The client marks read when the thread is visible.
    await touchVisitor(conversation, { markRead: false })
  }

  return {
    thread: conversation ? await buildThread(conversation, false) : null,
    visitor: participant.visitor
      ? {
          id: participant.visitor.id,
          email: participant.visitor.email,
          phone: participant.visitor.phone,
        }
      : null,
  }
}

export async function sendParticipantMessage(
  input: SendMessageInput,
  participant: SupportParticipant,
  context: SupportRequestContext,
): Promise<SupportThreadDto> {
  const identity = resolveParticipantIdentity(participant)

  if (!identity) {
    throw new ApiError(
      "Enter your email address to start a chat.",
      401,
      { code: "IDENTITY_REQUIRED" },
    )
  }

  const conversation = await findParticipantConversation(participant)

  if (!conversation) {
    // The first message creates the conversation, so simply entering an email
    // never leaves an empty thread in the admin inbox.
    return createConversation(
      {
        message: input.body,
        topic: "other",
        sourcePage: "",
        referrer: "",
      },
      participant,
      context,
    )
  }

  ensureOpen(conversation)

  await appendMessage(conversation, {
    senderType: identity.senderType,
    senderName: identity.name,
    senderUser: identity.userId,
    body: input.body,
    visibility: "public",
  })

  return buildThread(conversation, false)
}

export async function markParticipantRead(
  participant: SupportParticipant,
): Promise<void> {
  const conversation = await findParticipantConversation(participant)

  if (conversation) {
    await touchVisitor(conversation)
  }
}

/**
 * Opens (or starts) the single support conversation an admin shares with a
 * shop owner, so the platform console can message any shop directly.
 *
 * The thread is intentionally created without messages: the admin's first
 * reply fills it in, and the shop owner keeps seeing the same thread from their
 * "Chat with admin" drawer.
 */
export async function openShopOwnerConversation(
  shopId: string,
): Promise<SupportThreadDto> {
  if (!Types.ObjectId.isValid(shopId)) {
    throw ApiError.notFound("Shop not found.")
  }

  const shopObjectId = new Types.ObjectId(shopId)
  const shop = await ShopModel.findById(shopObjectId)

  if (!shop) {
    throw ApiError.notFound("Shop not found.")
  }

  // Prefer the shop administrator, then fall back to any account attached to
  // the shop so platform-managed shops without an explicit admin still work.
  const owner =
    (await UserModel.findOne({ shop: shopObjectId, role: "admin" }).sort({
      createdAt: 1,
    })) ??
    (await UserModel.findOne({ shop: shopObjectId }).sort({ createdAt: 1 }))

  if (!owner) {
    throw new ApiError(
      "This shop has no owner account to message yet.",
      409,
      { code: "SHOP_OWNER_MISSING" },
    )
  }

  let conversation = await findConversationForUser(owner._id)

  if (conversation) {
    // Keep the inbox snapshot in sync with the current shop/owner details and
    // reopen a closed thread so the admin can write right away.
    conversation.kind = "account"
    conversation.user = owner._id
    conversation.shop = shopObjectId
    conversation.shopName = shop.name
    conversation.visitorName = owner.name
    conversation.visitorEmail = owner.email
    conversation.visitorPhone =
      owner.phone || shop.phone || conversation.visitorPhone

    if (conversation.status === "closed") {
      conversation.status = "open"
      conversation.closedAt = null
      conversation.closedBy = null
    }

    conversation.lastSeenAt = new Date()
    await conversation.save()
  } else {
    const now = new Date()

    conversation = await SupportConversationModel.create({
      kind: "account",
      status: "open",
      topic: "other",
      visitorName: owner.name,
      visitorEmail: owner.email,
      visitorPhone: owner.phone || shop.phone || "",
      sourcePage: "",
      referrer: "",
      lastSeenAt: now,
      user: owner._id,
      shop: shopObjectId,
      shopName: shop.name,
      lastMessageAt: now,
      lastMessageBy: "system",
      lastMessagePreview: "",
      unreadForAdmin: 0,
      unreadForVisitor: 0,
      visitorLastReadAt: now,
    })
  }

  await touchAdmin(conversation)

  return buildThread(conversation, true)
}

export async function listConversations(
  query: ListConversationsQuery,
): Promise<SupportInboxResult> {
  await closeInactiveConversations()

  const searchFilter: Record<string, unknown> = query.q
    ? {
        $or: [
          { visitorName: { $regex: escapeRegex(query.q), $options: "i" } },
          { visitorEmail: { $regex: escapeRegex(query.q), $options: "i" } },
          { visitorPhone: { $regex: escapeRegex(query.q), $options: "i" } },
          { shopName: { $regex: escapeRegex(query.q), $options: "i" } },
          {
            lastMessagePreview: {
              $regex: escapeRegex(query.q),
              $options: "i",
            },
          },
        ],
      }
    : {}

  const listFilter: Record<string, unknown> = {
    ...searchFilter,
    ...(query.status === "all" ? {} : { status: query.status }),
    ...(query.unread === "true" ? { unreadForAdmin: { $gt: 0 } } : {}),
  }

  const [total, all, open, closed, unread] = await Promise.all([
    SupportConversationModel.countDocuments(listFilter),
    SupportConversationModel.countDocuments(searchFilter),
    SupportConversationModel.countDocuments({
      ...searchFilter,
      status: "open",
    }),
    SupportConversationModel.countDocuments({
      ...searchFilter,
      status: "closed",
    }),
    SupportConversationModel.countDocuments({
      ...searchFilter,
      unreadForAdmin: { $gt: 0 },
    }),
  ])

  const totalPages = Math.max(1, Math.ceil(total / query.pageSize))
  const page = Math.min(query.page, totalPages)

  const conversations = await SupportConversationModel.find(listFilter)
    .sort({ lastMessageAt: -1 })
    .skip((page - 1) * query.pageSize)
    .limit(query.pageSize)

  return {
    items: conversations.map(toConversationDto),
    page,
    pageSize: query.pageSize,
    total,
    totalPages,
    counts: { all, open, closed, unread },
  }
}

export async function getConversationThread(
  id: string,
): Promise<SupportThreadDto> {
  const conversation = await SupportConversationModel.findById(id)

  if (!conversation) {
    throw ApiError.notFound("Conversation not found.")
  }

  await touchAdmin(conversation)

  return buildThread(conversation, true)
}

export async function replyToConversation(
  id: string,
  input: AdminReplyInput,
  admin: PublicUser,
): Promise<SupportThreadDto> {
  const conversation = await SupportConversationModel.findById(id)

  if (!conversation) {
    throw ApiError.notFound("Conversation not found.")
  }

  ensureOpen(conversation)

  await appendMessage(conversation, {
    senderType: "admin",
    senderName: admin.name,
    senderUser: admin.id,
    body: input.body,
    visibility: input.visibility,
  })

  return buildThread(conversation, true)
}

export async function updateConversationStatus(
  id: string,
  input: UpdateConversationInput,
  adminId: string,
): Promise<SupportConversationDto> {
  const conversation = await SupportConversationModel.findById(id)

  if (!conversation) {
    throw ApiError.notFound("Conversation not found.")
  }

  if (input.status === "closed") {
    conversation.status = "closed"
    conversation.closedAt = new Date()
    conversation.closedBy = new Types.ObjectId(adminId)
  } else {
    conversation.status = "open"
    conversation.closedAt = null
    conversation.closedBy = null
  }

  await conversation.save()

  return toConversationDto(conversation)
}

export async function deleteConversation(id: string): Promise<void> {
  const conversation = await SupportConversationModel.findById(id)

  if (!conversation) {
    throw ApiError.notFound("Conversation not found.")
  }

  await Promise.all([
    SupportConversationModel.deleteOne({ _id: conversation._id }),
    SupportMessageModel.deleteMany({ conversation: conversation._id }),
  ])
}

export async function getUnreadSummary(): Promise<{
  conversations: number
  messages: number
}> {
  await closeInactiveConversations()

  const [summary] = await SupportConversationModel.aggregate<{
    conversations: number
    messages: number
  }>([
    { $match: { status: "open", unreadForAdmin: { $gt: 0 } } },
    {
      $group: {
        _id: null,
        conversations: { $sum: 1 },
        messages: { $sum: "$unreadForAdmin" },
      },
    },
  ])

  return {
    conversations: summary?.conversations ?? 0,
    messages: summary?.messages ?? 0,
  }
}
