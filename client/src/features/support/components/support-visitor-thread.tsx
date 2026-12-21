import { useEffect, useRef, useState } from "react"
import { MessageCircle, Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { SupportThread } from "../model/support"
import { SupportMessageList } from "./support-message-list"

interface SupportVisitorThreadProps {
  thread: SupportThread
  sending: boolean
  error?: string
  draft?: string
  onSend: (body: string) => Promise<void>
  onStartNew: () => void
  startingNew?: boolean
}

export function SupportVisitorThread({
  thread,
  sending,
  error,
  draft,
  onSend,
  onStartNew,
  startingNew = false,
}: SupportVisitorThreadProps) {
  const [body, setBody] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const closed = thread.conversation.status === "closed"

  useEffect(() => {
    setBody("")
  }, [thread.conversation.id])

  useEffect(() => {
    if (!draft) return

    setBody(draft)
    textareaRef.current?.focus()
  }, [draft])

  async function submit() {
    const value = body.trim()

    if (!value || sending || closed) return

    try {
      await onSend(value)
      setBody("")
      textareaRef.current?.focus()
    } catch {
      // The parent renders the API error above the composer. Keep the draft so
      // the visitor can retry without retyping.
    }
  }

  if (closed) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <SupportMessageList
          messages={thread.messages}
          viewer="visitor"
          emptyMessage="This conversation has no messages."
        />
        <div className="border-t border-border bg-muted/25 px-4 py-4 sm:px-5">
          <p className="text-center text-caption text-muted-foreground">
            This conversation is closed.
          </p>
          <Button
            type="button"
            variant="primary"
            className="mt-3 w-full"
            loading={startingNew}
            leftIcon={MessageCircle}
            onClick={onStartNew}
          >
            Start a new conversation
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SupportMessageList
        messages={thread.messages}
        viewer="visitor"
        emptyMessage="No messages yet. Say hello and we will help you."
      />

      <div className="border-t border-border bg-card px-3 py-3 sm:px-4">
        {error ? (
          <p
            role="alert"
            className="mb-2 rounded-control bg-danger-surface px-3 py-2 text-caption text-danger"
          >
            {error}
          </p>
        ) : null}

        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={body}
            rows={2}
            maxLength={2000}
            placeholder="Write a message..."
            aria-label="Message"
            disabled={sending}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault()
                void submit()
              }
            }}
            className={cn(
              "min-h-[64px] min-w-0 flex-1 resize-none rounded-control bg-card px-3 py-2.5",
              "text-body text-foreground placeholder:text-subtle-foreground",
              "shadow-[inset_0_0_0_1px_var(--color-border-strong)]",
              "transition-shadow outline-none focus:shadow-[inset_0_0_0_2px_var(--color-primary)]",
              "disabled:cursor-not-allowed disabled:bg-muted",
            )}
          />
          <Button
            type="button"
            size="icon"
            aria-label="Send message"
            loading={sending}
            disabled={!body.trim()}
            onClick={() => {
              void submit()
            }}
          >
            {sending ? null : <Send aria-hidden />}
          </Button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-subtle-foreground">
          <span>Enter to send, Shift + Enter for a new line.</span>
          <span className="tabular-nums">{body.length}/2000</span>
        </div>
      </div>
    </div>
  )
}
