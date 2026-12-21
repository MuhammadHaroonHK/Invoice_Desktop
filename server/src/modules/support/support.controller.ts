import type { Request, RequestHandler } from "express"

import { ApiError } from "../../lib/api-error.js"

import {
  adminReplySchema,
  createConversationSchema,
  identifyVisitorSchema,
  listConversationsQuerySchema,
  sendMessageSchema,
  updateConversationSchema,
} from "./support.schemas.js"
import {
  clearSupportCookie,
  getSupportCookie,
  setSupportCookie,
} from "./support.cookies.js"
import {
  createConversation,
  deleteConversation,
  getConversationThread,
  getCurrentSupport,
  getSupportConfig,
  getUnreadSummary,
  identifyVisitor,
  listConversations,
  markParticipantRead,
  openShopOwnerConversation,
  replyToConversation,
  resolveVisitorToken,
  sendParticipantMessage,
  updateConversationStatus,
} from "./support.service.js"
import type { SupportParticipant } from "./support.types.js"

async function participant(req: Request): Promise<SupportParticipant> {
  const cookies = req.cookies as Record<string, string> | undefined
  const browserToken = getSupportCookie(cookies)
  const result: SupportParticipant = {}

  if (req.user) {
    result.user = req.user
  } else if (browserToken) {
    const visitor = await resolveVisitorToken(browserToken)
    if (visitor) result.visitor = visitor
  }

  return result
}

function idParam(req: { params: { id?: string } }) {
  return typeof req.params.id === "string" ? req.params.id : ""
}

export const supportConfigHandler: RequestHandler = (_req, res) => {
  res.json({ config: getSupportConfig() })
}

export const currentConversationHandler: RequestHandler = async (
  req,
  res,
) => {
  const current = await getCurrentSupport(await participant(req))

  if (!current.thread && !current.visitor && !req.user) {
    clearSupportCookie(res)
  }

  res.json(current)
}

export const identifyVisitorHandler: RequestHandler = async (req, res) => {
  const input = identifyVisitorSchema.parse(req.body)
  const result = await identifyVisitor(input, {
    ip: req.ip,
    userAgent: req.get("user-agent") ?? undefined,
  })

  setSupportCookie(res, result.browserToken)

  res.json({ visitor: result.visitor, thread: result.thread })
}

export const createConversationHandler: RequestHandler = async (
  req,
  res,
) => {
  const input = createConversationSchema.parse(req.body)
  const thread = await createConversation(input, await participant(req), {
    ip: req.ip,
    userAgent: req.get("user-agent") ?? undefined,
  })

  res.status(201).json({ thread })
}

export const sendMessageHandler: RequestHandler = async (req, res) => {
  const input = sendMessageSchema.parse(req.body)
  const thread = await sendParticipantMessage(
    input,
    await participant(req),
    {
      ip: req.ip,
      userAgent: req.get("user-agent") ?? undefined,
    },
  )

  res.status(201).json({ thread })
}

export const markReadHandler: RequestHandler = async (req, res) => {
  await markParticipantRead(await participant(req))
  res.status(204).end()
}

export const listConversationsHandler: RequestHandler = async (req, res) => {
  const query = listConversationsQuerySchema.parse(req.query)
  res.json(await listConversations(query))
}

/** Opens the thread an admin uses to message a specific shop owner. */
export const openShopConversationHandler: RequestHandler = async (req, res) => {
  const shopId =
    typeof req.params.shopId === "string" ? req.params.shopId : ""
  const thread = await openShopOwnerConversation(shopId)

  res.json({ thread })
}

export const getConversationHandler: RequestHandler = async (req, res) => {
  const thread = await getConversationThread(idParam(req))
  res.json({ thread })
}

export const replyHandler: RequestHandler = async (req, res) => {
  if (!req.user) throw ApiError.unauthorized("Authentication required.")

  const input = adminReplySchema.parse(req.body)
  const thread = await replyToConversation(idParam(req), input, req.user)

  res.status(201).json({ thread })
}

export const updateStatusHandler: RequestHandler = async (req, res) => {
  if (!req.user) throw ApiError.unauthorized("Authentication required.")

  const input = updateConversationSchema.parse(req.body)
  const conversation = await updateConversationStatus(
    idParam(req),
    input,
    req.user.id,
  )

  res.json({ conversation })
}

export const deleteConversationHandler: RequestHandler = async (
  req,
  res,
) => {
  await deleteConversation(idParam(req))
  res.status(204).end()
}

export const unreadCountHandler: RequestHandler = async (_req, res) => {
  const summary = await getUnreadSummary()

  res.json({ count: summary.conversations, messages: summary.messages })
}
