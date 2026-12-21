import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

import {
  createSupportConversation,
  deleteSupportThread,
  fetchCurrentSupport,
  fetchSupportConfig,
  fetchSupportInbox,
  fetchSupportThread,
  fetchSupportUnreadSummary,
  identifySupportVisitor,
  markSupportThreadRead,
  openShopSupportConversation,
  replyToSupportThread,
  sendSupportMessage,
  updateSupportThreadStatus,
  type SupportInboxParams,
} from "../api/support.api"
import type {
  CreateSupportConversationInput,
  SupportCurrentState,
  SupportThread,
} from "../model/support"

export const supportKeys = {
  all: ["support"] as const,
  config: ["support", "config"] as const,
  current: ["support", "current"] as const,
  unread: ["support", "unread"] as const,
  inbox: (params: SupportInboxParams) =>
    ["support", "inbox", params] as const,
  adminThread: (id: string) => ["support", "admin", "thread", id] as const,
}

function invalidateLiveQueries(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: supportKeys.unread })
  void queryClient.invalidateQueries({ queryKey: ["support", "inbox"] })
}

function storeThread(queryClient: QueryClient, thread: SupportThread) {
  queryClient.setQueryData<SupportCurrentState>(
    supportKeys.current,
    (current) => ({
      thread,
      visitor: current?.visitor ?? null,
    }),
  )
}

export function useSupportConfig() {
  return useQuery({
    queryKey: supportKeys.config,
    queryFn: fetchSupportConfig,
    staleTime: 10 * 60_000,
  })
}

export function useSupportCurrent(
  enabled: boolean,
  active = enabled,
  idleInterval = 30_000,
) {
  return useQuery({
    queryKey: supportKeys.current,
    queryFn: fetchCurrentSupport,
    enabled,
    staleTime: 0,
    // Chat replies should reach a backgrounded tab (and refresh immediately
    // when the visitor returns) so the badge and notification stay current.
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: true,
    refetchInterval: (query) => {
      if (active) return 4_000

      // Visitors without a conversation only need a slow check.
      return query.state.data?.thread ? idleInterval : 60_000
    },
  })
}

/**
 * Unread admin replies for a signed-in shop account. Shares the current-thread
 * query cache with the chat launcher, so no extra request is made.
 */
export function useShopChatUnread(enabled: boolean) {
  return (
    useSupportCurrent(enabled, false, 10_000).data?.thread?.conversation
      .unreadForVisitor ?? 0
  )
}

export function useIdentifySupportVisitor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: identifySupportVisitor,
    onSuccess: (result) => {
      queryClient.setQueryData<SupportCurrentState>(supportKeys.current, {
        thread: result.thread,
        visitor: result.visitor,
      })
      invalidateLiveQueries(queryClient)
    },
  })
}

export function useCreateSupportConversation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateSupportConversationInput) =>
      createSupportConversation(input),
    onSuccess: (thread) => {
      storeThread(queryClient, thread)
      invalidateLiveQueries(queryClient)
    },
  })
}

export function useSendSupportMessage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: string) => sendSupportMessage(body),
    onSuccess: (thread) => {
      storeThread(queryClient, thread)
      invalidateLiveQueries(queryClient)
    },
  })
}

export function useMarkSupportThreadRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: markSupportThreadRead,
    onSuccess: () => {
      queryClient.setQueryData<SupportCurrentState>(
        supportKeys.current,
        (current) =>
          current?.thread
            ? {
                ...current,
                thread: {
                  ...current.thread,
                  conversation: {
                    ...current.thread.conversation,
                    unreadForVisitor: 0,
                  },
                },
              }
            : current,
      )
    },
  })
}

export function useSupportUnreadSummary(enabled: boolean) {
  return useQuery({
    queryKey: supportKeys.unread,
    queryFn: fetchSupportUnreadSummary,
    enabled,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: true,
    refetchInterval: enabled ? 10_000 : false,
  })
}

export function useSupportInbox(params: SupportInboxParams) {
  return useQuery({
    queryKey: supportKeys.inbox(params),
    queryFn: () => fetchSupportInbox(params),
    placeholderData: keepPreviousData,
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
  })
}

export function useSupportAdminThread(id: string | null) {
  return useQuery({
    queryKey: supportKeys.adminThread(id ?? ""),
    queryFn: () => fetchSupportThread(id ?? ""),
    enabled: Boolean(id),
    staleTime: 0,
    refetchInterval: id ? 4_000 : false,
    refetchIntervalInBackground: false,
  })
}

/** Opens the conversation an admin shares with a shop owner. */
export function useOpenShopSupportConversation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (shopId: string) => openShopSupportConversation(shopId),
    onSuccess: (thread) => {
      queryClient.setQueryData(
        supportKeys.adminThread(thread.conversation.id),
        thread,
      )
      invalidateLiveQueries(queryClient)
    },
  })
}

export function useReplyToSupportThread(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      body,
      visibility,
    }: {
      body: string
      visibility: "public" | "internal"
    }) => replyToSupportThread(id, body, visibility),
    onSuccess: (thread) => {
      queryClient.setQueryData(supportKeys.adminThread(id), thread)
      invalidateLiveQueries(queryClient)
    },
  })
}

export function useUpdateSupportThreadStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string
      status: "open" | "closed"
    }) => updateSupportThreadStatus(id, status),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: supportKeys.adminThread(variables.id),
      })
      invalidateLiveQueries(queryClient)
    },
  })
}

export function useDeleteSupportThread() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteSupportThread(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({
        queryKey: supportKeys.adminThread(id),
      })
      invalidateLiveQueries(queryClient)
    },
  })
}
