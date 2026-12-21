import { http } from "@/lib/http"

import {
  supportConfigSchema,
  supportCurrentStateSchema,
  supportIdentityResultSchema,
  supportInboxResultSchema,
  supportThreadSchema,
  type CreateSupportConversationInput,
  type SupportConfig,
  type SupportCurrentState,
  type SupportIdentityFormValues,
  type SupportIdentityResult,
  type SupportInboxResult,
  type SupportThread,
} from "../model/support"

interface ThreadResponse {
  thread: unknown
}

function parseThread(payload: ThreadResponse): SupportThread {
  return supportThreadSchema.parse(payload.thread)
}

export async function fetchSupportConfig(): Promise<SupportConfig> {
  const payload = await http.get<{ config: unknown }>("/support/config", {
    skipAuth: true,
  })

  return supportConfigSchema.parse(payload.config)
}

export async function fetchCurrentSupport(): Promise<SupportCurrentState> {
  return supportCurrentStateSchema.parse(
    await http.get<unknown>("/support/conversations/current"),
  )
}

export async function identifySupportVisitor(
  input: SupportIdentityFormValues,
): Promise<SupportIdentityResult> {
  return supportIdentityResultSchema.parse(
    await http.post<unknown>("/support/identity", input, {
      skipAuth: true,
    }),
  )
}

export async function createSupportConversation(
  input: CreateSupportConversationInput,
): Promise<SupportThread> {
  const payload = await http.post<ThreadResponse>(
    "/support/conversations",
    input,
  )

  return parseThread(payload)
}

export async function sendSupportMessage(body: string): Promise<SupportThread> {
  const payload = await http.post<ThreadResponse>(
    "/support/conversations/current/messages",
    { body },
  )

  return parseThread(payload)
}

export async function markSupportThreadRead(): Promise<void> {
  await http.post<void>("/support/conversations/current/read")
}

export interface SupportInboxParams {
  status: "open" | "closed" | "all"
  unread: boolean
  q: string
  page: number
  pageSize: number
}

export async function fetchSupportInbox(
  params: SupportInboxParams,
): Promise<SupportInboxResult> {
  const payload = await http.get<unknown>("/support/conversations", {
    query: {
      status: params.status,
      unread: params.unread ? "true" : "false",
      q: params.q.trim() || undefined,
      page: params.page,
      pageSize: params.pageSize,
    },
  })

  return supportInboxResultSchema.parse(payload)
}

export async function fetchSupportThread(id: string): Promise<SupportThread> {
  const payload = await http.get<ThreadResponse>(
    `/support/conversations/${encodeURIComponent(id)}`,
  )

  return parseThread(payload)
}

/**
 * Opens the admin↔shop-owner thread for a shop, creating it on the first visit.
 * React StrictMode mounts the inbox twice, so share the in-flight request to
 * avoid opening two conversations for the same shop.
 */
const pendingShopThreads = new Map<string, Promise<SupportThread>>()

export function openShopSupportConversation(
  shopId: string,
): Promise<SupportThread> {
  const pending = pendingShopThreads.get(shopId)

  if (pending) return pending

  const request = http
    .post<ThreadResponse>(
      `/support/conversations/for-shop/${encodeURIComponent(shopId)}`,
    )
    .then(parseThread)
    .finally(() => {
      pendingShopThreads.delete(shopId)
    })

  pendingShopThreads.set(shopId, request)

  return request
}

export async function replyToSupportThread(
  id: string,
  body: string,
  visibility: "public" | "internal",
): Promise<SupportThread> {
  const payload = await http.post<ThreadResponse>(
    `/support/conversations/${encodeURIComponent(id)}/messages`,
    {
      body,
      visibility,
    },
  )

  return parseThread(payload)
}

export async function updateSupportThreadStatus(
  id: string,
  status: "open" | "closed",
): Promise<void> {
  await http.patch(`/support/conversations/${encodeURIComponent(id)}`, {
    status,
  })
}

export async function deleteSupportThread(id: string): Promise<void> {
  await http.delete(`/support/conversations/${encodeURIComponent(id)}`)
}

export interface SupportUnreadSummary {
  /** Conversations that still contain unread visitor messages. */
  conversations: number
  /** Total unread visitor messages across those conversations. */
  messages: number
}

export async function fetchSupportUnreadSummary(): Promise<SupportUnreadSummary> {
  const payload = await http.get<{ count?: number; messages?: number }>(
    "/support/unread-count",
  )

  const conversations = payload.count ?? 0

  return {
    conversations,
    messages: payload.messages ?? conversations,
  }
}
