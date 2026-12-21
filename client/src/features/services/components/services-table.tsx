import {
  AlertCircle,
  Loader2,
  Pencil,
  Power,
  SearchX,
  Trash2,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { formatCurrency } from "@/lib/format/currency"
import { cn } from "@/lib/utils"

import type { ServiceItem } from "../model/service"

const manageColumns =
  "xl:grid-cols-[minmax(0,1fr)_130px_80px_100px_96px_104px] 3xl:grid-cols-[minmax(0,1fr)_150px_90px_110px_100px_110px]"

const readOnlyColumns =
  "xl:grid-cols-[minmax(0,1fr)_130px_80px_100px_96px] 3xl:grid-cols-[minmax(0,1fr)_150px_90px_110px_100px]"

interface ServicesTableProps {
  items: ServiceItem[]
  canManage: boolean
  isLoading: boolean
  isFetching: boolean
  errorMessage?: string
  togglingId?: string
  onEdit: (item: ServiceItem) => void
  onToggle: (item: ServiceItem) => void
  onDelete: (item: ServiceItem) => void
  onRetry: () => void
  onClearFilters: () => void
}

function CategoryChip({ children }: { children: string }) {
  return (
    <span className="inline-flex max-w-full items-center truncate rounded-md bg-muted px-2 py-[3px] text-caption-medium text-muted-foreground">
      {children}
    </span>
  )
}

function RowActions({
  item,
  pending,
  onEdit,
  onToggle,
  onDelete,
}: {
  item: ServiceItem
  pending: boolean
  onEdit: (item: ServiceItem) => void
  onToggle: (item: ServiceItem) => void
  onDelete: (item: ServiceItem) => void
}) {
  return (
    <div className="flex items-center justify-end gap-2">
      <button
        type="button"
        onClick={() => onEdit(item)}
        aria-label={`Edit ${item.name}`}
        title="Edit"
        className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
      >
        <Pencil className="size-[18px]" aria-hidden />
      </button>

      <button
        type="button"
        onClick={() => onToggle(item)}
        disabled={pending}
        aria-label={`${item.isActive ? "Deactivate" : "Activate"} ${item.name}`}
        title={item.isActive ? "Deactivate" : "Activate"}
        className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-[18px] animate-spin" aria-hidden />
        ) : (
          <Power className="size-[18px]" aria-hidden />
        )}
      </button>

      <button
        type="button"
        onClick={() => onDelete(item)}
        aria-label={`Delete ${item.name}`}
        title="Delete"
        className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-danger-surface hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
      >
        <Trash2 className="size-[18px]" aria-hidden />
      </button>
    </div>
  )
}

function MobileActions({
  item,
  pending,
  onEdit,
  onToggle,
  onDelete,
}: {
  item: ServiceItem
  pending: boolean
  onEdit: (item: ServiceItem) => void
  onToggle: (item: ServiceItem) => void
  onDelete: (item: ServiceItem) => void
}) {
  return (
    <div className="mt-3 flex flex-wrap justify-end gap-2">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        leftIcon={Pencil}
        onClick={() => onEdit(item)}
      >
        Edit
      </Button>

      <Button
        type="button"
        variant="secondary"
        size="sm"
        leftIcon={pending ? Loader2 : Power}
        loading={pending}
        onClick={() => onToggle(item)}
      >
        {item.isActive ? "Deactivate" : "Activate"}
      </Button>

      <Button
        type="button"
        variant="secondary"
        size="sm"
        leftIcon={Trash2}
        className="text-danger hover:bg-danger-surface hover:text-danger"
        onClick={() => onDelete(item)}
      >
        Delete
      </Button>
    </div>
  )
}

/**
 * Figma catalog table. At the 1440px frame it uses the exact six-column
 * layout; from `xl` down it becomes a card list so names, descriptions and
 * actions never force horizontal page scrolling.
 */
export function ServicesTable({
  items,
  canManage,
  isLoading,
  isFetching,
  errorMessage,
  togglingId,
  onEdit,
  onToggle,
  onDelete,
  onRetry,
  onClearFilters,
}: ServicesTableProps) {
  const columns = canManage ? manageColumns : readOnlyColumns
  const isEmpty = !isLoading && !errorMessage && items.length === 0

  return (
    <section
      aria-label="Services and items catalog"
      aria-busy={isFetching || undefined}
      className="overflow-hidden surface-card"
    >
      {canManage ? (
        <div
          className={cn(
            "hidden h-11 items-center gap-4 border-b border-border bg-muted px-6 text-caption-medium text-muted-foreground xl:grid",
            columns,
          )}
        >
          <span>Name &amp; description</span>
          <span>Category</span>
          <span>Type</span>
          <span className="text-right">Unit price</span>
          <span>Status</span>
          <span className="text-right">Actions</span>
        </div>
      ) : (
        <div
          className={cn(
            "hidden h-11 items-center gap-4 border-b border-border bg-muted px-6 text-caption-medium text-muted-foreground xl:grid",
            columns,
          )}
        >
          <span>Name &amp; description</span>
          <span>Category</span>
          <span>Type</span>
          <span className="text-right">Unit price</span>
          <span>Status</span>
        </div>
      )}

      {isLoading ? (
        <>
          <div className="hidden xl:block">
            {Array.from({ length: 10 }, (_, index) => (
              <div
                key={index}
                className={cn(
                  "grid h-16 items-center gap-4 border-b border-border px-6 last:border-b-0",
                  columns,
                )}
              >
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="h-3 w-3/5" />
                </div>
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-4 w-14" />
                <Skeleton className="ml-auto h-4 w-16" />
                <Skeleton className="h-6 w-16" />
                {canManage ? <Skeleton className="ml-auto h-5 w-10" /> : null}
              </div>
            ))}
          </div>

          <div className="divide-y divide-border xl:hidden">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                  <Skeleton className="h-6 w-16" />
                </div>
                <div className="mt-3 flex gap-2">
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="ml-auto h-5 w-16" />
                </div>
              </div>
            ))}
          </div>
        </>
      ) : null}

      {!isLoading && errorMessage ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-danger-surface text-danger">
            <AlertCircle className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-h3 text-foreground">Could not load the catalog</p>
            <p className="mt-1 text-body text-muted-foreground">
              {errorMessage}
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : null}

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <SearchX className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-h3 text-foreground">No services or items found</p>
            <p className="mt-1 text-body text-muted-foreground">
              Try a different search term or clear the status filter.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={onClearFilters}
          >
            Clear filters
          </Button>
        </div>
      ) : null}

      {!isLoading && !errorMessage && items.length > 0 ? (
        <>
          <div
            className={cn(
              "hidden transition-opacity xl:block",
              isFetching && "opacity-60",
            )}
          >
            {items.map((item) => (
              <div
                key={item.id}
                className={cn(
                  "grid h-16 items-center gap-4 border-b border-border px-6 transition-colors last:border-b-0 hover:bg-muted/50",
                  columns,
                )}
              >
                <div className="min-w-0">
                  <p
                    className={cn(
                      "truncate text-body-medium",
                      item.isActive ? "text-foreground" : "text-subtle-foreground",
                    )}
                    title={item.name}
                  >
                    {item.name}
                  </p>
                  <p
                    className="truncate text-caption text-muted-foreground"
                    title={item.description}
                  >
                    {item.description || "—"}
                  </p>
                </div>

                <div className="min-w-0">
                  <CategoryChip>{item.category}</CategoryChip>
                </div>

                <span className="text-body text-muted-foreground">
                  {item.type}
                </span>

                <span
                  className={cn(
                    "text-right text-body-medium",
                    item.isActive ? "text-foreground" : "text-subtle-foreground",
                  )}
                >
                  {formatCurrency(item.unitPrice)}
                </span>

                <span>
                  <StatusBadge status={item.isActive ? "active" : "inactive"} />
                </span>

                {canManage ? (
                  <RowActions
                    item={item}
                    pending={togglingId === item.id}
                    onEdit={onEdit}
                    onToggle={onToggle}
                    onDelete={onDelete}
                  />
                ) : null}
              </div>
            ))}
          </div>

          <ul className="divide-y divide-border xl:hidden">
            {items.map((item) => (
              <li key={item.id} className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "truncate text-body-medium",
                        item.isActive
                          ? "text-foreground"
                          : "text-subtle-foreground",
                      )}
                    >
                      {item.name}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-caption text-muted-foreground">
                      {item.description || "—"}
                    </p>
                  </div>
                  <StatusBadge
                    status={item.isActive ? "active" : "inactive"}
                    className="shrink-0"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <CategoryChip>{item.category}</CategoryChip>
                  <span className="text-caption text-muted-foreground">
                    {item.type}
                  </span>
                  <span
                    className={cn(
                      "ml-auto text-body-medium",
                      item.isActive
                        ? "text-foreground"
                        : "text-subtle-foreground",
                    )}
                  >
                    {formatCurrency(item.unitPrice)}
                  </span>
                </div>

                {canManage ? (
                  <MobileActions
                    item={item}
                    pending={togglingId === item.id}
                    onEdit={onEdit}
                    onToggle={onToggle}
                    onDelete={onDelete}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  )
}
