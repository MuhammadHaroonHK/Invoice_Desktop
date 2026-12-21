import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import {
  ArrowLeft,
  CheckCircle2,
  RotateCcw,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { getInitials } from "@/lib/format/name"
import { getErrorMessage } from "@/lib/http"
import { cn } from "@/lib/utils"

import {
  useDeleteSupportThread,
  useReplyToSupportThread,
  useSupportAdminThread,
  useUpdateSupportThreadStatus,
} from "../hooks/use-support"
import { SupportMessageList } from "./support-message-list"

interface SupportConversationPanelProps {
  id: string
  onBack: () => void
  onDeleted: () => void
}

export function SupportConversationPanel({
  id,
  onBack,
  onDeleted,
}: SupportConversationPanelProps) {
  const query = useSupportAdminThread(id)
  const reply = useReplyToSupportThread(id)
  const toggleStatus = useUpdateSupportThreadStatus()
  const remove = useDeleteSupportThread()

  const [body, setBody] = useState("")
  const [deleteOpen, setDeleteOpen] = useState(false)
  const composerRef = useRef<HTMLTextAreaElement>(null)

  const thread = query.data
  const conversation = thread?.conversation
  const closed = conversation?.status === "closed"

  const resizeComposer = useCallback(() => {
    const composer = composerRef.current

    if (!composer) return

    composer.style.height = "auto"
    const height = Math.min(composer.scrollHeight, 240)
    composer.style.height = `${height}px`
    composer.style.overflowY = composer.scrollHeight > height ? "auto" : "hidden"
  }, [])

  useLayoutEffect(() => {
    resizeComposer()
  }, [body, resizeComposer])

  useEffect(() => {
    window.addEventListener("resize", resizeComposer)
    return () => window.removeEventListener("resize", resizeComposer)
  }, [resizeComposer])

  useEffect(() => {
    setBody("")
    setDeleteOpen(false)
  }, [id])

  async function handleSend() {
    const value = body.trim()

    if (!value || !conversation) return

    try {
      await reply.mutateAsync({
        body: value,
        visibility: "public",
      })

      setBody("")
      toast.success("Reply sent", {
        description:
          conversation.kind === "account"
            ? "The shop owner will see it in their chat."
            : "The visitor will see it in the chat.",
      })
    } catch (error) {
      toast.error("Could not send reply", {
        description: getErrorMessage(error),
      })
    }
  }

  async function handleToggleStatus() {
    if (!conversation) return

    try {
      await toggleStatus.mutateAsync({
        id,
        status: closed ? "open" : "closed",
      })
      toast.success(closed ? "Conversation reopened" : "Conversation closed")
    } catch (error) {
      toast.error("Could not update the conversation", {
        description: getErrorMessage(error),
      })
    }
  }

  async function handleDelete() {
    try {
      await remove.mutateAsync(id)
      toast.success("Conversation deleted")
      setDeleteOpen(false)
      onDeleted()
    } catch (error) {
      toast.error("Could not delete the conversation", {
        description: getErrorMessage(error),
      })
    }
  }

  if (query.isPending) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
        </div>
        <div className="flex-1 space-y-4 p-5">
          <Skeleton className="h-20 w-2/3 rounded-2xl" />
          <Skeleton className="ml-auto h-16 w-3/5 rounded-2xl" />
          <Skeleton className="h-20 w-1/2 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (query.isError || !thread || !conversation) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-caption text-muted-foreground">
          {query.error
            ? getErrorMessage(query.error, "Could not load this conversation.")
            : "This conversation is no longer available."}
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            void query.refetch()
          }}
        >
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-border px-3 py-3 sm:px-4">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Back to conversations"
          className="lg:hidden"
          onClick={onBack}
        >
          <ArrowLeft aria-hidden />
        </Button>

        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full text-caption-medium font-semibold",
            conversation.kind === "account"
              ? "bg-primary-subtle text-primary"
              : "bg-muted text-muted-foreground",
          )}
          aria-hidden
        >
          {getInitials(conversation.visitorName || "Visitor")}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-body-medium font-semibold text-foreground">
              {conversation.visitorName}
            </h2>
            <StatusBadge
              status={closed ? "inactive" : "active"}
              label={closed ? "Closed" : "Open"}
            />
          </div>
          <p className="mt-0.5 truncate text-caption text-muted-foreground">
            {conversation.visitorEmail}
            {conversation.shopName ? ` - ${conversation.shopName}` : ""}
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-label={closed ? "Reopen conversation" : "Close conversation"}
          loading={toggleStatus.isPending}
          leftIcon={closed ? RotateCcw : CheckCircle2}
          onClick={() => {
            void handleToggleStatus()
          }}
        >
          <span className="hidden sm:inline">
            {closed ? "Reopen" : "Close"}
          </span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Delete conversation"
          className="text-muted-foreground hover:bg-danger-surface hover:text-danger"
          onClick={() => setDeleteOpen(true)}
        >
          <Trash2 aria-hidden />
        </Button>
      </header>

      <SupportMessageList
        messages={thread.messages}
        viewer="admin"
        emptyMessage={
          conversation.kind === "account"
            ? "No messages yet. Send the first message to this shop owner."
            : "This conversation has no messages."
        }
      />

      {closed ? (
        <div className="border-t border-border bg-muted/25 px-4 py-4 text-center">
          <p className="text-caption text-muted-foreground">
            This conversation is closed. Reopen it to reply.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-2"
            leftIcon={RotateCcw}
            loading={toggleStatus.isPending}
            onClick={() => {
              void handleToggleStatus()
            }}
          >
            Reopen conversation
          </Button>
        </div>
      ) : (
        <div className="border-t border-border bg-card px-3 py-3 sm:px-4">
          <textarea
            ref={composerRef}
            value={body}
            rows={1}
            maxLength={2000}
            disabled={reply.isPending}
            placeholder={
              conversation.kind === "account"
                ? "Write a message to the shop owner..."
                : "Write a reply to the visitor..."
            }
            aria-label={
              conversation.kind === "account"
                ? "Write a message to the shop owner"
                : "Write a reply to the visitor"
            }
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                (event.ctrlKey || event.metaKey) &&
                !event.shiftKey
              ) {
                event.preventDefault()
                void handleSend()
              }
            }}
            className={cn(
              "min-h-11 max-h-60 w-full resize-none rounded-control bg-card px-3 py-2.5",
              "text-body text-foreground placeholder:text-subtle-foreground",
              "shadow-[inset_0_0_0_1px_var(--color-border-strong)]",
              "transition-shadow outline-none focus:shadow-[inset_0_0_0_2px_var(--color-primary)]",
              "disabled:cursor-not-allowed disabled:bg-muted",
            )}
          />

          {reply.error ? (
            <p
              role="alert"
              className="mt-2 rounded-control bg-danger-surface px-3 py-2 text-caption text-danger"
            >
              {getErrorMessage(
                reply.error,
                "Your reply could not be sent. Please try again.",
              )}
            </p>
          ) : null}

          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-[11px] text-subtle-foreground tabular-nums">
              {body.length}/2000
            </span>
            <Button
              type="button"
              size="sm"
              loading={reply.isPending}
              disabled={!body.trim()}
              onClick={() => {
                void handleSend()
              }}
            >
              Send
            </Button>
          </div>
        </div>
      )}

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete this conversation?</DialogTitle>
            <DialogDescription>
              This permanently removes the conversation, its messages and any
              secure links. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              disabled={remove.isPending}
              onClick={() => setDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={remove.isPending}
              onClick={() => {
                void handleDelete()
              }}
            >
              Delete conversation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
