import { useEffect, useRef, useState } from "react"
import { MessageCircle, Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface SupportStartChatProps {
  email: string
  draft?: string
  sending: boolean
  error?: string
  onSend: (body: string) => Promise<void>
}

/**
 * Shown after the visitor has identified but before their first message. The
 * conversation is created by the server on that first send, so the admin inbox
 * never receives empty threads.
 */
export function SupportStartChat({
  email,
  draft,
  sending,
  error,
  onSend,
}: SupportStartChatProps) {
  const [body, setBody] = useState(draft ?? "")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!draft) return

    setBody(draft)
    textareaRef.current?.focus()
  }, [draft])

  async function submit() {
    const value = body.trim()

    if (!value || sending) return

    try {
      await onSend(value)
      setBody("")
      textareaRef.current?.focus()
    } catch {
      // The parent renders the API error above the composer.
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary-subtle text-primary">
          <MessageCircle className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="text-h3 text-foreground">You are all set</h2>
          <p className="mx-auto mt-1 max-w-xs text-caption leading-5 text-muted-foreground">
            Chatting as <span className="break-all">{email}</span>. Send your
            first message and our team will reply here.
          </p>
        </div>
      </div>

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
            placeholder="Write your first message..."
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
