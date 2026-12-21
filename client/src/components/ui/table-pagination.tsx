import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type PageItem = number | "ellipsis"

function getPageItems(currentPage: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const items: PageItem[] = [1]

  let start = Math.max(2, currentPage - 1)
  let end = Math.min(totalPages - 1, currentPage + 1)

  if (currentPage <= 2) {
    start = 2
    end = 3
  } else if (currentPage >= totalPages - 1) {
    start = totalPages - 2
    end = totalPages - 1
  }

  if (start > 2) items.push("ellipsis")
  for (let page = start; page <= end; page += 1) items.push(page)
  if (end < totalPages - 1) items.push("ellipsis")
  items.push(totalPages)

  return items
}

export interface TablePaginationProps {
  page: number
  totalPages: number
  totalItems: number
  pageSize: number
  onPageChange: (page: number) => void
  /** Singular noun used in the range, e.g. "invoice" or "item". */
  itemLabel: string
  ariaLabel: string
  /**
   * `plain` keeps the original invoice-history styling. `outlined` renders the
   * 36px bordered controls used by the Services & Items frame.
   */
  appearance?: "plain" | "outlined"
  /** Extra muted text after the result count (e.g. "· sorted by newest"). */
  summarySuffix?: string
  className?: string
}

/**
 * Shared table footer: result range on the left and page controls on the
 * right. Both appearances are responsive, wrapping vertically on phones.
 */
export function TablePagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel,
  ariaLabel,
  appearance = "plain",
  summarySuffix,
  className,
}: TablePaginationProps) {
  const firstItem = totalItems === 0 ? 0 : (page - 1) * pageSize + 1
  const lastItem = Math.min(page * pageSize, totalItems)
  const pageItems = getPageItems(page, totalPages)
  const outlined = appearance === "outlined"
  const plural = totalItems === 1 ? itemLabel : `${itemLabel}s`

  return (
    <footer
      className={cn(
        "flex flex-col gap-3",
        outlined
          ? "sm:flex-row sm:items-center sm:justify-between"
          : "border-t border-border px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between xl:px-8",
        className,
      )}
    >
      <p
        className={cn(
          outlined ? "text-body" : "text-caption",
          "text-muted-foreground",
        )}
      >
        {totalItems === 0
          ? `Showing 0 of 0 ${plural}`
          : `Showing ${firstItem}–${lastItem} of ${totalItems} ${plural}`}
        {summarySuffix ? (
          <span className="hidden xs:inline"> {summarySuffix}</span>
        ) : null}
      </p>

      {totalPages > 1 ? (
        <nav
          aria-label={ariaLabel}
          className={cn(
            "flex flex-wrap items-center",
            outlined ? "gap-2" : "gap-1 sm:gap-2",
          )}
        >
          {outlined ? (
            <>
              <button
                type="button"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                aria-label="Previous page"
                className={cn(
                  "flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors",
                  "hover:bg-muted hover:text-foreground",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  "disabled:pointer-events-none disabled:opacity-40",
                )}
              >
                <ChevronLeft className="size-4" aria-hidden />
              </button>

              {pageItems.map((item, index) =>
                item === "ellipsis" ? (
                  <span
                    key={`ellipsis-${index}`}
                    aria-hidden
                    className="flex size-9 items-center justify-center text-caption text-subtle-foreground"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    aria-current={item === page ? "page" : undefined}
                    aria-label={`Page ${item}`}
                    onClick={() => onPageChange(item)}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-lg border text-body-medium transition-colors",
                      "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      item === page
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {item}
                  </button>
                ),
              )}

              <button
                type="button"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                aria-label="Next page"
                className={cn(
                  "flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors",
                  "hover:bg-muted hover:text-foreground",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  "disabled:pointer-events-none disabled:opacity-40",
                )}
              >
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                aria-label="Previous page"
                className="size-7 sm:size-8"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </Button>

              {pageItems.map((item, index) =>
                item === "ellipsis" ? (
                  <span
                    key={`ellipsis-${index}`}
                    aria-hidden
                    className="flex size-7 items-center justify-center text-caption text-subtle-foreground sm:size-8"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    aria-current={item === page ? "page" : undefined}
                    aria-label={`Page ${item}`}
                    onClick={() => onPageChange(item)}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-md text-caption-medium transition-colors sm:size-8",
                      "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      item === page
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {item}
                  </button>
                ),
              )}

              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                aria-label="Next page"
                className="size-7 sm:size-8"
              >
                <ChevronRight className="size-4" aria-hidden />
              </Button>
            </>
          )}
        </nav>
      ) : null}
    </footer>
  )
}
