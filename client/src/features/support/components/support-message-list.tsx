import { useEffect, useRef, useState } from "react"
import { MessageCircle } from "lucide-react"

import { getInitials } from "@/lib/format/name"
import { formatActivityDate } from "@/lib/format/date"
import { cn } from "@/lib/utils"

import type { SupportMessage } from "../model/support"

interface SupportMessageListProps {
  messages: SupportMessage[]
  viewer: "visitor" | "admin"
  className?: string
  emptyMessage?: string
}

function senderLabel(message: SupportMessage, viewer: "visitor" | "admin") {
  if (message.senderType === "admin") {
    return message.senderName ? `Support - ${message.senderName}` : "Support"
  }

  if (message.senderType === "system") return "System"

  if (viewer === "admin") {
    return message.senderName || "Visitor"
  }

  return "You"
}

export function SupportMessageList({
  messages,
  viewer,
  className,
  emptyMessage = "No messages yet. Say hello and we will help you.",
}: SupportMessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [stickToBottom, setStickToBottom] = useState(true)

  useEffect(() => {
    const container = containerRef.current

    if (!container || !stickToBottom) return

    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    })
  }, [messages.length, stickToBottom])

  // A reply banner or a resized composer can shrink the log after a message
  // arrives. Keep the newest message visible when the reader is already at the
  // bottom, without yanking the view if they scrolled up to read history.
  useEffect(() => {
    const container = containerRef.current

    if (!container || typeof ResizeObserver === "undefined") return

    const observer = new ResizeObserver(() => {
      if (stickToBottom) {
        container.scrollTop = container.scrollHeight
      }
    })

    observer.observe(container)

    return () => observer.disconnect()
  }, [stickToBottom])

  function handleScroll() {
    const container = containerRef.current

    if (!container) return

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight

    setStickToBottom(distanceFromBottom < 120)
  }

  if (messages.length === 0) {
    return (
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-6 text-center",
          className,
        )}
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <MessageCircle className="size-5" aria-hidden />
        </span>
        <p className="max-w-xs text-caption leading-5 text-muted-foreground">
          {emptyMessage}
        </p>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      role="log"
      aria-live="polite"
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-5 sm:px-5",
        className,
      )}
    >
      {messages.map((message) => {
        if (message.senderType === "system") {
          return (
            <p
              key={message.id}
              className="self-center rounded-full bg-muted px-3 py-1 text-caption text-muted-foreground"
            >
              {message.body}
            </p>
          )
        }

        if (message.visibility === "internal") {
          return (
            <div
              key={message.id}
              className="w-full rounded-control border border-warning/25 bg-warning-surface/70 px-3.5 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-overline text-warning uppercase">
                  Internal note
                </span>
                <span className="text-caption text-muted-foreground">
                  {formatActivityDate(message.createdAt)}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words text-caption leading-5 text-foreground">
                {message.body}
              </p>
            </div>
          )
        }

        const isOwn =
          viewer === "visitor"
            ? message.senderType === "guest" || message.senderType === "user"
            : message.senderType === "admin"

        return (
          <div
            key={message.id}
            className={cn(
              "flex w-full items-end gap-2",
              isOwn ? "flex-row-reverse" : "flex-row",
            )}
          >
            {!isOwn ? (
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                  message.senderType === "admin"
                    ? "bg-primary-subtle text-primary"
                    : "bg-muted text-muted-foreground",
                )}
                aria-hidden
              >
                {getInitials(message.senderName || "Support")}
              </span>
            ) : null}

            <div
              className={cn(
                "flex max-w-[85%] flex-col gap-1",
                isOwn ? "items-end" : "items-start",
              )}
            >
              <span className="px-1 text-[11px] font-medium text-muted-foreground">
                {senderLabel(message, viewer)}
              </span>
              <div
                className={cn(
                  "rounded-2xl px-3.5 py-2.5 text-body leading-6 shadow-sm",
                  isOwn
                    ? "rounded-br-md bg-primary text-primary-foreground"
                    : "rounded-bl-md border border-border bg-card text-foreground",
                )}
              >
                <p className="whitespace-pre-wrap break-words">
                  {message.body}
                </p>
              </div>
              <span className="px-1 text-[11px] text-subtle-foreground">
                {formatActivityDate(message.createdAt)}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
