import { Router } from "express"
import { rateLimit } from "express-rate-limit"

import {
  optionalAuth,
  requireAuth,
  requirePlatformAdmin,
} from "../../middlewares/authenticate.js"

import {
  createConversationHandler,
  currentConversationHandler,
  deleteConversationHandler,
  getConversationHandler,
  identifyVisitorHandler,
  listConversationsHandler,
  markReadHandler,
  openShopConversationHandler,
  replyHandler,
  sendMessageHandler,
  supportConfigHandler,
  unreadCountHandler,
  updateStatusHandler,
} from "./support.controller.js"

const identityLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many chat attempts. Please try again later.",
    code: "TOO_MANY_REQUESTS",
  },
})

const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many conversations started. Please try again later.",
    code: "TOO_MANY_REQUESTS",
  },
})

const messageLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "You are sending messages too quickly. Please wait a moment.",
    code: "TOO_MANY_REQUESTS",
  },
})

export const supportRouter: Router = Router()

supportRouter.get("/config", supportConfigHandler)
supportRouter.post(
  "/identity",
  identityLimiter,
  optionalAuth,
  identifyVisitorHandler,
)

supportRouter.get(
  "/conversations/current",
  optionalAuth,
  currentConversationHandler,
)
supportRouter.post(
  "/conversations",
  createLimiter,
  optionalAuth,
  createConversationHandler,
)
supportRouter.post(
  "/conversations/current/messages",
  messageLimiter,
  optionalAuth,
  sendMessageHandler,
)
supportRouter.post(
  "/conversations/current/read",
  optionalAuth,
  markReadHandler,
)

supportRouter.get(
  "/conversations",
  requireAuth,
  requirePlatformAdmin,
  listConversationsHandler,
)
supportRouter.post(
  "/conversations/for-shop/:shopId",
  requireAuth,
  requirePlatformAdmin,
  openShopConversationHandler,
)
supportRouter.get(
  "/conversations/:id",
  requireAuth,
  requirePlatformAdmin,
  getConversationHandler,
)
supportRouter.post(
  "/conversations/:id/messages",
  requireAuth,
  requirePlatformAdmin,
  replyHandler,
)
supportRouter.patch(
  "/conversations/:id",
  requireAuth,
  requirePlatformAdmin,
  updateStatusHandler,
)
supportRouter.delete(
  "/conversations/:id",
  requireAuth,
  requirePlatformAdmin,
  deleteConversationHandler,
)
supportRouter.get(
  "/unread-count",
  requireAuth,
  requirePlatformAdmin,
  unreadCountHandler,
)
