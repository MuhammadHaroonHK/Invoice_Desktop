import { useEffect, useState } from "react"
import { ArrowLeft, Loader2, MessagesSquare } from "lucide-react"
import { Link } from "react-router-dom"

import { routes } from "@/config/routes"
import { useAuth } from "@/features/auth"
import { useBranding } from "@/features/branding"
import { getErrorMessage } from "@/lib/http"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"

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
import { SupportIdentityForm } from "../components/support-identity-form"
import { SupportStartChat } from "../components/support-start-chat"
import { SupportVisitorThread } from "../components/support-visitor-thread"

export function SupportPage() {
  const { user, isLoading: authLoading } = useAuth()
  const { platform } = useBranding()
  const [forceNew, setForceNew] = useState(false)
  const isShopUser = Boolean(user?.shopId)

  const currentQuery = useSupportCurrent(true)
  const identify = useIdentifySupportVisitor()
  const create = useCreateSupportConversation()
  const send = useSendSupportMessage()
  const { mutate: markThreadRead } = useMarkSupportThreadRead()

  const current = currentQuery.data ?? emptySupportCurrentState
  const thread = forceNew ? null : current.thread
  const visitor = current.visitor
  const identified = Boolean(user || visitor)
  const visibleUnread = thread?.conversation.unreadForVisitor ?? 0

  useDocumentTitle(`Support chat - ${platform.name}`)

  useEffect(() => {
    if (visibleUnread > 0) {
      markThreadRead()
    }
  }, [markThreadRead, visibleUnread])

  async function handleIdentify(values: SupportIdentityFormValues) {
    try {
      await identify.mutateAsync(values)
    } catch {
      // identify.error renders inside the form.
    }
  }

  async function handleCreate(body: string) {
    try {
      await create.mutateAsync({
        message: body,
        sourcePage: window.location.href,
      })
      setForceNew(false)
    } catch {
      // create.error renders inside the composer.
    }
  }

  function handleStartNew() {
    setForceNew(true)
  }

  const loading = authLoading || (currentQuery.isLoading && !forceNew)

  return (
    <div className="min-h-dvh bg-slate-50 px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <Link
          to={
            isShopUser
              ? routes.dashboard
              : user
                ? routes.adminOverview
                : routes.landing
          }
          className="inline-flex items-center gap-1.5 text-caption text-slate-500 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          {isShopUser
            ? "Back to dashboard"
            : user
              ? "Back to overview"
              : `Back to ${platform.name}`}
        </Link>

        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_64px_-24px_rgba(15,23,42,0.18)]">
          <header className="flex items-center gap-3 bg-slate-950 px-5 py-4 text-white">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-white/10 text-emerald-300">
              <MessagesSquare className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <h1 className="text-body-medium text-white">
                {isShopUser ? "Chat with admin" : "Support chat"}
              </h1>
              <p className="mt-0.5 text-caption text-slate-400">
                {thread
                  ? thread.conversation.status === "closed"
                    ? "This conversation is closed"
                    : "Continue the conversation"
                  : identified
                    ? "Send your first message"
                    : "Enter your email to start"}
              </p>
            </div>
          </header>

          <div className="flex h-[min(680px,calc(100dvh-13rem))] min-h-[320px] flex-col">
            {loading ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
                <Loader2 className="size-6 animate-spin" aria-hidden />
                <p className="text-caption">Opening your conversation...</p>
              </div>
            ) : thread ? (
              <SupportVisitorThread
                thread={thread}
                sending={send.isPending}
                error={
                  send.error
                    ? getErrorMessage(
                        send.error,
                        "Your message could not be sent. Please try again.",
                      )
                    : undefined
                }
                onSend={async (body) => {
                  await send.mutateAsync(body)
                }}
                onStartNew={handleStartNew}
                startingNew={false}
              />
            ) : identified ? (
              <SupportStartChat
                email={visitor?.email ?? user?.email ?? ""}
                sending={create.isPending}
                error={
                  create.error
                    ? getErrorMessage(
                        create.error,
                        "We could not start the conversation. Please try again.",
                      )
                    : undefined
                }
                onSend={handleCreate}
              />
            ) : (
              <SupportIdentityForm
                initialEmail={user?.email ?? ""}
                submitting={identify.isPending}
                error={
                  identify.error
                    ? getErrorMessage(
                        identify.error,
                        "We could not open this chat. Please try again.",
                      )
                    : undefined
                }
                onSubmit={(values) => {
                  void handleIdentify(values)
                }}
              />
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-caption text-slate-500">
          Your conversation stays inside this chat. No email is sent.
        </p>
      </div>
    </div>
  )
}
