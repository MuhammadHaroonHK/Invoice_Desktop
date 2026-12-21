import { LockKeyhole, MessageCircle, RefreshCw, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import type { AuthUser } from "@/features/auth"
import { useBranding } from "@/features/branding"
import type { SupportChatRequest } from "@/lib/support-chat"

import {
  supportTopicLabels,
  type SupportIdentityFormValues,
  type SupportThread,
  type SupportVisitor,
} from "../model/support"
import { SupportIdentityForm } from "./support-identity-form"
import { SupportStartChat } from "./support-start-chat"
import { SupportVisitorThread } from "./support-visitor-thread"

interface SupportPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: AuthUser | null
  thread: SupportThread | null
  visitor: SupportVisitor | null
  isLoading: boolean
  loadError?: string
  onRetry: () => void
  request: SupportChatRequest | null
  onIdentify: (values: SupportIdentityFormValues) => Promise<void>
  identifying: boolean
  identifyError?: string
  onCreate: (body: string) => Promise<void>
  creating: boolean
  createError?: string
  onSend: (body: string) => Promise<void>
  sending: boolean
  sendError?: string
  onStartNew: () => void
  startingNew?: boolean
}

export function SupportPanel({
  open,
  onOpenChange,
  user,
  thread,
  visitor,
  isLoading,
  loadError,
  onRetry,
  request,
  onIdentify,
  identifying,
  identifyError,
  onCreate,
  creating,
  createError,
  onSend,
  sending,
  sendError,
  onStartNew,
  startingNew = false,
}: SupportPanelProps) {
  const { platform } = useBranding()
  const status = thread?.conversation.status
  const identified = Boolean(user || visitor)
  const isShopUser = Boolean(user?.shopId)
  const email = visitor?.email ?? user?.email ?? ""
  const title = isShopUser ? "Chat with admin" : "Support chat"
  const subtitle = thread
    ? `${supportTopicLabels[thread.conversation.topic]}${status === "closed" ? " - Closed" : ""}`
    : isShopUser
      ? `Signed in as ${user?.name ?? "your shop"}`
      : "We reply here in this chat"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="bottom-4 left-auto right-4 top-auto flex h-[660px] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[420px] translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[420px]"
      >
        <DialogHeader className="flex-row items-center justify-between gap-3 space-y-0 bg-slate-950 px-4 py-3.5 text-white">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-tile bg-white/10 text-emerald-300">
              <MessageCircle className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <DialogTitle className="truncate text-caption-medium text-white">
                {title}
              </DialogTitle>
              <DialogDescription className="truncate text-[11px] text-slate-400">
                {subtitle}
              </DialogDescription>
            </div>
          </div>

          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X aria-hidden />
              <span className="sr-only">Close chat</span>
            </Button>
          </DialogClose>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col bg-background">
          {thread ? (
            <SupportVisitorThread
              thread={thread}
              sending={sending}
              error={sendError}
              draft={request?.message}
              onSend={onSend}
              onStartNew={onStartNew}
              startingNew={startingNew}
            />
          ) : isLoading ? (
            <div className="flex flex-1 flex-col gap-4 p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="ml-auto h-16 w-3/4 rounded-2xl" />
              <div className="mt-auto space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
          ) : loadError ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-danger-surface text-danger">
                <RefreshCw className="size-5" aria-hidden />
              </span>
              <p className="text-caption leading-5 text-muted-foreground">
                {loadError}
              </p>
              <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
                Try again
              </Button>
            </div>
          ) : identified ? (
            <SupportStartChat
              email={email}
              draft={request?.message}
              sending={creating}
              error={createError}
              onSend={onCreate}
            />
          ) : (
            <SupportIdentityForm
              initialEmail={user?.email ?? ""}
              submitting={identifying}
              error={identifyError}
              onSubmit={(values) => {
                void onIdentify(values)
              }}
            />
          )}
        </div>

        <footer className="flex items-center justify-center gap-1.5 border-t border-border bg-muted/25 px-3 py-2 text-[11px] text-subtle-foreground">
          <LockKeyhole className="size-3" aria-hidden />
          <span>
            {user
              ? `Signed in as ${user.name}`
              : `${platform.name} support - no account needed`}
          </span>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
