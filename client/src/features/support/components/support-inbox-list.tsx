import { formatActivityDate } from "@/lib/format/date"
import { getInitials } from "@/lib/format/name"
import { cn } from "@/lib/utils"

import {
  supportTopicLabels,
  type SupportConversation,
} from "../model/support"

interface SupportInboxListProps {
  items: SupportConversation[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function SupportInboxList({
  items,
  selectedId,
  onSelect,
}: SupportInboxListProps) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {items.map((conversation) => {
        const selected = conversation.id === selectedId
        const unread = conversation.unreadForAdmin > 0
        const closed = conversation.status === "closed"

        return (
          <button
            key={conversation.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(conversation.id)}
            className={cn(
              "flex w-full gap-3 border-b border-border px-3 py-3 text-left transition-colors",
              "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
              selected ? "bg-primary-subtle/60" : "hover:bg-muted/45",
            )}
          >
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                conversation.kind === "account"
                  ? "bg-primary-subtle text-primary"
                  : "bg-muted text-muted-foreground",
              )}
              aria-hidden
            >
              {getInitials(conversation.visitorName || "Visitor")}
            </span>

            <span className="min-w-0 flex-1">
              <span className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    "truncate text-body-medium text-foreground",
                    unread && "font-semibold",
                  )}
                >
                  {conversation.visitorName}
                </span>
                <span className="shrink-0 text-[11px] text-subtle-foreground">
                  {formatActivityDate(conversation.lastMessageAt)}
                </span>
              </span>

              <span className="mt-0.5 flex items-center gap-1.5 truncate text-caption text-muted-foreground">
                <span className="truncate">
                  {conversation.shopName ||
                    supportTopicLabels[conversation.topic]}
                </span>
                {closed ? (
                  <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Closed
                  </span>
                ) : null}
              </span>

              <span className="mt-1 flex items-center gap-2">
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-caption",
                    unread ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {conversation.lastMessagePreview || "No messages yet"}
                </span>
                {unread ? (
                  <span className="flex min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground tabular-nums">
                    {conversation.unreadForAdmin > 9
                      ? "9+"
                      : conversation.unreadForAdmin}
                  </span>
                ) : null}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
