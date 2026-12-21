import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, MessagesSquare } from "lucide-react"
import { useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { SearchInput } from "@/components/ui/search-input"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/http"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { cn } from "@/lib/utils"

import { SupportConversationPanel } from "../components/support-conversation-panel"
import { SupportInboxList } from "../components/support-inbox-list"
import {
  useOpenShopSupportConversation,
  useSupportInbox,
} from "../hooks/use-support"

const PAGE_SIZE = 20

type StatusFilter = "all" | "open" | "closed"

export function SupportInboxPage() {
  const [status, setStatus] = useState<StatusFilter>("open")
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)

  const shopId = searchParams.get("shop")
  const { mutateAsync: openShopThread } = useOpenShopSupportConversation()
  const openedShopRef = useRef<string | null>(null)

  const query = useSupportInbox({
    status,
    unread: unreadOnly,
    q: search,
    page,
    pageSize: PAGE_SIZE,
  })

  const items = useMemo(() => query.data?.items ?? [], [query.data])
  const counts = query.data?.counts
  const serverPage = query.data?.page

  useDocumentTitle("Support inbox")

  const clearShopParam = useCallback(() => {
    setSearchParams(
      (current) => {
        if (!current.has("shop")) return current

        const next = new URLSearchParams(current)
        next.delete("shop")
        return next
      },
      { replace: true },
    )
  }, [setSearchParams])

  // "Message owner" in Manage shops deep-links here with ?shop=<id>. Open the
  // shop owner's thread (creating it on first contact) and focus it.
  useEffect(() => {
    if (!shopId || openedShopRef.current === shopId) return

    openedShopRef.current = shopId

    openShopThread(shopId)
      .then((thread) => {
        setFocusedId(thread.conversation.id)
        setSelectedId(thread.conversation.id)
        clearShopParam()
      })
      .catch((error: unknown) => {
        toast.error("Could not message this shop owner", {
          description: getErrorMessage(error),
        })
        clearShopParam()
      })
  }, [clearShopParam, openShopThread, shopId])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextSearch = searchInput.trim()

      if (nextSearch === search) return

      setSearch(nextSearch)
      setPage(1)
      setSelectedId(null)
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [search, searchInput])

  useEffect(() => {
    if (serverPage !== undefined && serverPage !== page) {
      setPage(serverPage)
    }
  }, [page, serverPage])

  useEffect(() => {
    // Keep a deep-linked shop conversation selected until the refreshed inbox
    // contains it, even while the list is still empty or stale.
    if (focusedId) {
      setSelectedId(focusedId)

      if (items.some((item) => item.id === focusedId)) {
        setFocusedId(null)
      }

      return
    }

    if (items.length === 0) {
      if (selectedId) setSelectedId(null)
      return
    }

    if (selectedId && items.some((item) => item.id === selectedId)) return

    const desktop = window.matchMedia("(min-width: 1024px)").matches

    if (selectedId || desktop) {
      setSelectedId(items[0]?.id ?? null)
    }
  }, [focusedId, items, selectedId])

  function changeStatus(next: StatusFilter) {
    setStatus(next)
    setPage(1)
    setSelectedId(null)
  }

  const statusItems = [
    { value: "all" as const, label: "All", count: counts?.all },
    { value: "open" as const, label: "Open", count: counts?.open },
    { value: "closed" as const, label: "Closed", count: counts?.closed },
  ]

  return (
    <div className="p-4 sm:p-6">
      <div className="flex h-[calc(100dvh-8.5rem)] min-h-[420px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm lg:min-h-[480px] lg:grid lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside
          className={cn(
            "min-h-0 flex-col border-border lg:flex lg:border-r",
            selectedId ? "hidden" : "flex",
          )}
        >
          <div className="border-b border-border p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-caption-medium text-foreground">
                  Conversations
                </h2>
                <p className="mt-0.5 text-caption text-muted-foreground">
                  {counts?.open ?? 0} open
                  {counts?.unread ? ` - ${counts.unread} unread` : ""}
                </p>
              </div>
              <span className="rounded-full bg-primary-subtle px-2 py-0.5 text-[10px] font-semibold text-primary tabular-nums">
                {counts?.all ?? 0} total
              </span>
            </div>

            <div className="mt-3">
              <SearchInput
                aria-label="Search conversations"
                placeholder="Search name, email or shop..."
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>

            <div className="mt-2 flex items-center gap-2">
              <SegmentedTabs
                ariaLabel="Conversation status"
                value={status}
                onChange={changeStatus}
                items={statusItems}
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                variant={unreadOnly ? "primary" : "secondary"}
                size="sm"
                aria-pressed={unreadOnly}
                onClick={() => {
                  setUnreadOnly((current) => !current)
                  setPage(1)
                  setSelectedId(null)
                }}
              >
                Unread
              </Button>
            </div>
          </div>

          {query.isPending ? (
            <div className="flex-1 space-y-px overflow-hidden">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="flex gap-3 border-b border-border px-3 py-3"
                >
                  <Skeleton className="size-9 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : query.isError ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 text-center">
              <p className="text-caption leading-5 text-muted-foreground">
                {getErrorMessage(
                  query.error,
                  "Could not load the support inbox.",
                )}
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
          ) : items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <MessagesSquare className="size-5" aria-hidden />
              </span>
              <p className="text-caption leading-5 text-muted-foreground">
                {search || unreadOnly
                  ? "No conversations match these filters."
                  : "New visitor messages will appear here."}
              </p>
            </div>
          ) : (
            <SupportInboxList
              items={items}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          )}

          <div className="flex shrink-0 items-center justify-between border-t border-border px-3 py-2">
            <span className="text-[11px] text-muted-foreground">
              Page {query.data?.page ?? 1} of {query.data?.totalPages ?? 1}
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                aria-label="Previous page"
                className="size-7"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                aria-label="Next page"
                className="size-7"
                disabled={page >= (query.data?.totalPages ?? 1)}
                onClick={() => setPage((current) => current + 1)}
              >
                <ChevronRight aria-hidden />
              </Button>
            </div>
          </div>
        </aside>

        <section
          className={cn(
            "min-h-0 flex-1 flex-col lg:flex",
            selectedId ? "flex" : "hidden",
          )}
        >
          {selectedId ? (
            <SupportConversationPanel
              id={selectedId}
              onBack={() => setSelectedId(null)}
              onDeleted={() => setSelectedId(null)}
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <MessagesSquare className="size-5" aria-hidden />
              </span>
              <div>
                <h2 className="text-h3 text-foreground">
                  Select a conversation
                </h2>
                <p className="mt-1 max-w-sm text-caption leading-5 text-muted-foreground">
                  Pick a conversation from the inbox to read the messages and
                  reply to the visitor.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
