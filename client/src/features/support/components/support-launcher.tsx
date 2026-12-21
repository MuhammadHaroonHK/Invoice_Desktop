import { useEffect, useState } from "react"
import { MessageCircle } from "lucide-react"
import { useLocation } from "react-router-dom"

import { routes } from "@/config/routes"
import { isPlatformAdmin, useAuth } from "@/features/auth"
import { useNotificationSound } from "@/lib/hooks/use-notification-sound"
import { getErrorMessage } from "@/lib/http"
import {
  subscribeSupportChat,
  type SupportChatRequest,
} from "@/lib/support-chat"
import { cn } from "@/lib/utils"

import {
  useCreateSupportConversation,
  useIdentifySupportVisitor,
  useMarkSupportThreadRead,
  useSendSupportMessage,
  useSupportCurrent,
} from "../hooks/use-support"
import {
  emptySupportCurrentState,
  type SupportIdentityFormValues,
} from "../model/support"
import { SupportPanel } from "./support-panel"

export function SupportLauncher() {
  const { user, isLoading } = useAuth()
  const { pathname } = useLocation()
  const platformAdmin = isPlatformAdmin(user)
  const isShopUser = Boolean(user?.shopId)
  const isShopOwner = Boolean(user?.shopId && user.role === "admin")
  const chatLabel = isShopUser ? "Chat with admin" : "Chat with us"
  const hidden = isLoading || platformAdmin || pathname === routes.support
  const [open, setOpen] = useState(false)
  const [forceNew, setForceNew] = useState(false)
  const [request, setRequest] = useState<SupportChatRequest | null>(null)

  const currentQuery = useSupportCurrent(!hidden, open, 10_000)
  const identifyMutation = useIdentifySupportVisitor()
  const createMutation = useCreateSupportConversation()
  const sendMutation = useSendSupportMessage()
  const { mutate: markThreadRead } = useMarkSupportThreadRead()

  const current = currentQuery.data ?? emptySupportCurrentState
  const thread = forceNew ? null : current.thread
  const visitor = current.visitor
  const unread = current.thread?.conversation.unreadForVisitor ?? 0
  const visibleUnread = thread?.conversation.unreadForVisitor ?? 0

  useNotificationSound(unread, !hidden && !open, currentQuery.isSuccess)

  useEffect(() => {
    if (open && visibleUnread > 0) {
      markThreadRead()
    }
  }, [markThreadRead, open, visibleUnread])

  useEffect(() => {
    return subscribeSupportChat((next) => {
      setRequest(next)
      setForceNew(false)
      setOpen(true)
    })
  }, [])

  if (hidden) return null

  async function handleIdentify(values: SupportIdentityFormValues) {
    try {
      await identifyMutation.mutateAsync(values)
      // Keep the pending request so a prefilled landing-page message becomes
      // the draft in the composer.
    } catch {
      // identifyError renders inside the identity form.
    }
  }

  async function handleCreate(body: string) {
    try {
      await createMutation.mutateAsync({
        message: body,
        topic: request?.topic,
        sourcePage:
          request?.sourcePage ??
          (typeof window !== "undefined" ? window.location.href : ""),
      })
      setForceNew(false)
      setRequest(null)
    } catch {
      // createError renders inside the composer.
    }
  }

  function handleStartNew() {
    setForceNew(true)
    setRequest({
      topic: current.thread?.conversation.topic ?? "other",
      message: "",
      sourcePage: typeof window !== "undefined" ? window.location.href : "",
    })
  }

  const showFloatingButton = !isShopOwner || (!open && unread > 0)

  return (
    <>
      {showFloatingButton ? (
        <button
          type="button"
          aria-label={
            unread > 0 ? `${chatLabel}, ${unread} unread` : chatLabel
          }
          aria-expanded={open}
          onClick={() => {
            setOpen((current) => !current)
            if (open) setForceNew(false)
          }}
          className={cn(
            "fixed right-4 bottom-4 z-40 inline-flex h-14 items-center justify-center gap-2 rounded-full",
            "bg-primary px-4 text-primary-foreground shadow-[0_12px_32px_-8px_rgba(37,99,235,0.55)]",
            "transition-transform hover:scale-[1.02] hover:bg-brand-700 active:scale-100",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            "sm:right-6 sm:bottom-6 sm:h-12",
          )}
        >
          <MessageCircle className="size-5" aria-hidden />
          <span className="hidden text-body-medium sm:inline">{chatLabel}</span>
          {unread > 0 ? (
            <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-semibold text-white ring-2 ring-background">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </button>
      ) : null}

      <SupportPanel
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setForceNew(false)
        }}
        user={user}
        thread={thread}
        visitor={visitor}
        isLoading={currentQuery.isPending && !forceNew}
        loadError={
          currentQuery.error
            ? getErrorMessage(currentQuery.error, "Could not load this chat.")
            : undefined
        }
        onRetry={() => {
          void currentQuery.refetch()
        }}
        request={request}
        onIdentify={handleIdentify}
        identifying={identifyMutation.isPending}
        identifyError={
          identifyMutation.error
            ? getErrorMessage(
                identifyMutation.error,
                "We could not open this chat. Please try again.",
              )
            : undefined
        }
        onCreate={handleCreate}
        creating={createMutation.isPending}
        createError={
          createMutation.error
            ? getErrorMessage(
                createMutation.error,
                "We could not start the conversation. Please try again.",
              )
            : undefined
        }
        onSend={async (body) => {
          await sendMutation.mutateAsync(body)
        }}
        sending={sendMutation.isPending}
        sendError={
          sendMutation.error
            ? getErrorMessage(
                sendMutation.error,
                "Your message could not be sent. Please try again.",
              )
            : undefined
        }
        onStartNew={handleStartNew}
        startingNew={forceNew}
      />
    </>
  )
}
