import {
  CreditCard,
  Info,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Power,
  PowerOff,
  Store,
  Trash2,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

import { PLAN_LABELS, type PlanType, type ShopItem } from "../model/shop"

interface ShopsTableProps {
  shops: ShopItem[]
  isLoading: boolean
  togglingId?: string | null
  deletingId?: string | null
  onEdit: (shop: ShopItem) => void
  onToggleActive: (shop: ShopItem) => void
  onDelete: (shop: ShopItem) => void
  onSetPlan: (shop: ShopItem) => void
  onViewDetails: (shop: ShopItem) => void
  onMessage: (shop: ShopItem) => void
  onClearFilters?: () => void
}

const rowGrid =
  "xl:grid-cols-[minmax(0,1fr)_120px_160px_130px_90px_56px] 3xl:grid-cols-[minmax(0,1fr)_140px_180px_140px_100px_232px]"

function ShopIdentity({ shop }: { shop: ShopItem }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-body-medium text-foreground">{shop.name}</p>
      <p className="mt-0.5 truncate text-caption text-muted-foreground">
        {shop.address || "No address on file"}
      </p>
    </div>
  )
}

function ShopLoginIdentity({ shop }: { shop: ShopItem }) {
  if (!shop.login) {
    return (
      <p className="text-caption text-subtle-foreground">
        No login configured
      </p>
    )
  }

  return (
    <div className="min-w-0">
      <p className="truncate text-body text-foreground">
        {shop.login.username}
      </p>
      <p className="mt-0.5 truncate text-caption text-muted-foreground">
        {shop.login.email}
      </p>
    </div>
  )
}

function PlanBadge({
  plan,
  planExpiresAt,
}: {
  plan: PlanType | null
  planExpiresAt: string | null
}) {
  const isExpired = planExpiresAt ? Date.parse(planExpiresAt) <= Date.now() : false
  const noPlan = !plan

  if (noPlan) {
    return <span className="text-caption text-subtle-foreground">No plan</span>
  }

  if (isExpired) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-danger-surface px-2 py-0.5 text-caption-medium text-danger">
        Expired
      </span>
    )
  }

  const colors: Record<PlanType, string> = {
    trial: "bg-warning-surface text-warning",
    monthly: "bg-primary-subtle text-primary",
    "six-months": "bg-success-surface text-success",
    "one-year": "bg-sky-50 text-sky-700",
    lifetime: "bg-emerald-50 text-emerald-700",
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption-medium ${colors[plan]}`}
    >
      {PLAN_LABELS[plan]}
    </span>
  )
}

function MemberSince({ days }: { days: number }) {
  if (days === 0)
    return <span className="text-caption text-muted-foreground">Today</span>
  if (days === 1)
    return <span className="text-caption text-muted-foreground">1 day</span>
  if (days < 30)
    return (
      <span className="text-caption text-muted-foreground">{days} days</span>
    )
  const months = Math.floor(days / 30)
  if (months < 12)
    return (
      <span className="text-caption text-muted-foreground">{months} mo</span>
    )
  const years = Math.floor(months / 12)
  return (
    <span className="text-caption text-muted-foreground">
      {years}y {months % 12}mo
    </span>
  )
}

/** Inline action buttons — used on very wide screens (3xl+) */
function ShopActionsInline({
  shop,
  togglingId,
  deletingId,
  onEdit,
  onToggleActive,
  onDelete,
  onSetPlan,
  onViewDetails,
  onMessage,
}: {
  shop: ShopItem
  togglingId?: string | null
  deletingId?: string | null
  onEdit: (shop: ShopItem) => void
  onToggleActive: (shop: ShopItem) => void
  onDelete: (shop: ShopItem) => void
  onSetPlan: (shop: ShopItem) => void
  onViewDetails: (shop: ShopItem) => void
  onMessage: (shop: ShopItem) => void
}) {
  const isToggling = togglingId === shop.id
  const isDeleting = deletingId === shop.id
  const ToggleIcon = shop.isActive ? PowerOff : Power

  return (
    <div className="flex items-center justify-end gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => onMessage(shop)}
        disabled={!shop.login}
        aria-label={`Message ${shop.name} owner`}
        title={
          shop.login
            ? "Message shop owner"
            : "This shop has no owner account"
        }
      >
        <MessageSquare aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => onViewDetails(shop)}
        aria-label={`View details for ${shop.name}`}
        title="View shop details"
      >
        <Info aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => onSetPlan(shop)}
        aria-label={`Set plan for ${shop.name}`}
        title="Set plan"
      >
        <CreditCard aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => onEdit(shop)}
        aria-label={`Edit ${shop.name}`}
        title="Edit shop"
      >
        <Pencil aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => onToggleActive(shop)}
        disabled={isToggling || isDeleting}
        aria-label={
          shop.isActive
            ? `Deactivate ${shop.name}`
            : `Activate ${shop.name}`
        }
        title={shop.isActive ? "Deactivate shop" : "Activate shop"}
      >
        {isToggling ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : (
          <ToggleIcon aria-hidden />
        )}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="text-danger hover:bg-danger-surface hover:text-danger"
        onClick={() => onDelete(shop)}
        disabled={isToggling || isDeleting}
        aria-label={`Delete ${shop.name}`}
        title="Delete shop"
      >
        {isDeleting ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : (
          <Trash2 aria-hidden />
        )}
      </Button>
    </div>
  )
}

/** Dropdown actions — used on xl up to 3xl where space is tighter */
function ShopActionsDropdown({
  shop,
  togglingId,
  deletingId,
  onEdit,
  onToggleActive,
  onDelete,
  onSetPlan,
  onViewDetails,
  onMessage,
}: {
  shop: ShopItem
  togglingId?: string | null
  deletingId?: string | null
  onEdit: (shop: ShopItem) => void
  onToggleActive: (shop: ShopItem) => void
  onDelete: (shop: ShopItem) => void
  onSetPlan: (shop: ShopItem) => void
  onViewDetails: (shop: ShopItem) => void
  onMessage: (shop: ShopItem) => void
}) {
  const isToggling = togglingId === shop.id
  const isDeleting = deletingId === shop.id
  const ToggleIcon = shop.isActive ? PowerOff : Power

  return (
    <div className="flex items-center justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="h-8 w-8"
            aria-label={`Actions for ${shop.name}`}
            title="Shop actions"
          >
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem
            onClick={() => onMessage(shop)}
            disabled={!shop.login}
          >
            <MessageSquare aria-hidden />
            <span>Message owner</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onViewDetails(shop)}>
            <Info aria-hidden />
            <span>View details</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onSetPlan(shop)}>
            <CreditCard aria-hidden />
            <span>Set plan</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onEdit(shop)}>
            <Pencil aria-hidden />
            <span>Edit shop</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => onToggleActive(shop)}
            disabled={isToggling || isDeleting}
          >
            {isToggling ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <ToggleIcon aria-hidden />
            )}
            <span>{shop.isActive ? "Deactivate" : "Activate"}</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onDelete(shop)}
            disabled={isToggling || isDeleting}
            className="text-danger focus:bg-danger-surface focus:text-danger"
          >
            {isDeleting ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <Trash2 aria-hidden />
            )}
            <span>Delete shop</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/**
 * Chooses inline buttons (3xl+) or dropdown (below 3xl).
 * Both render the exact same callbacks — no functionality change.
 */
function ShopActions(props: {
  shop: ShopItem
  togglingId?: string | null
  deletingId?: string | null
  onEdit: (shop: ShopItem) => void
  onToggleActive: (shop: ShopItem) => void
  onDelete: (shop: ShopItem) => void
  onSetPlan: (shop: ShopItem) => void
  onViewDetails: (shop: ShopItem) => void
  onMessage: (shop: ShopItem) => void
}) {
  return (
    <>
      <div className="3xl:hidden">
        <ShopActionsDropdown {...props} />
      </div>
      <div className="hidden 3xl:block">
        <ShopActionsInline {...props} />
      </div>
    </>
  )
}

function TableSkeleton() {
  return (
    <>
      <div
        className={cn(
          "hidden h-11 items-center gap-4 border-b border-border bg-muted px-6 xl:grid",
          rowGrid,
        )}
      >
        {["Shop", "Phone", "Login", "Plan", "Status", "Actions"].map(
          (label) => (
            <Skeleton key={label} className="h-3 w-16" />
          ),
        )}
      </div>

      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className={cn(
            "hidden h-[88px] items-center gap-4 border-b border-border px-6 last:border-b-0 xl:grid",
            rowGrid,
          )}
        >
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-4 w-24" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-36" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="ml-auto h-8 w-8 3xl:w-52" />
        </div>
      ))}

      <div className="divide-y divide-border xl:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
        ))}
      </div>
    </>
  )
}

export function ShopsTable({
  shops,
  isLoading,
  togglingId,
  deletingId,
  onEdit,
  onToggleActive,
  onDelete,
  onSetPlan,
  onViewDetails,
  onMessage,
  onClearFilters,
}: ShopsTableProps) {
  return (
    <div className="overflow-hidden surface-card">
      {isLoading ? (
        <TableSkeleton />
      ) : shops.length === 0 ? (
        <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Store className="size-6" aria-hidden />
          </div>
          <div>
            <p className="text-body-medium text-foreground">No shops found</p>
            <p className="mt-1 text-caption text-muted-foreground">
              Try a different search or status filter.
            </p>
          </div>
          {onClearFilters ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClearFilters}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div role="table" aria-label="Shops" className="hidden xl:block">
            <div
              role="row"
              className={cn(
                "grid h-11 items-center gap-4 border-b border-border bg-muted px-6",
                rowGrid,
              )}
            >
              {["Shop", "Phone", "Login", "Plan", "Status", "Actions"].map(
                (label) => (
                  <span
                    key={label}
                    role="columnheader"
                    className={cn(
                      "text-caption-medium text-muted-foreground",
                      label === "Actions" && "text-right",
                    )}
                  >
                    {label}
                  </span>
                ),
              )}
            </div>

            {shops.map((shop) => (
              <div
                key={shop.id}
                role="row"
                className={cn(
                  "grid h-[88px] items-center gap-4 border-b border-border px-6 transition-colors last:border-b-0 hover:bg-muted/40",
                  rowGrid,
                )}
              >
                <div role="cell" className="min-w-0">
                  <ShopIdentity shop={shop} />
                </div>
                <div role="cell" className="min-w-0">
                  <p className="truncate text-body text-foreground">
                    {shop.phone}
                  </p>
                </div>
                <div role="cell" className="min-w-0">
                  <ShopLoginIdentity shop={shop} />
                </div>
                <div role="cell">
                  <PlanBadge
                    plan={shop.plan}
                    planExpiresAt={shop.planExpiresAt}
                  />
                </div>
                <div role="cell">
                  <StatusBadge
                    status={shop.isActive ? "active" : "inactive"}
                  />
                </div>
                <div role="cell">
                  <ShopActions
                    shop={shop}
                    togglingId={togglingId}
                    deletingId={deletingId}
                    onEdit={onEdit}
                    onToggleActive={onToggleActive}
                    onDelete={onDelete}
                    onSetPlan={onSetPlan}
                    onViewDetails={onViewDetails}
                    onMessage={onMessage}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="divide-y divide-border xl:hidden">
            {shops.map((shop) => (
              <article key={shop.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <ShopIdentity shop={shop} />
                  <StatusBadge
                    status={shop.isActive ? "active" : "inactive"}
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 text-caption sm:grid-cols-2">
                  <div>
                    <p className="text-subtle-foreground">Phone</p>
                    <p className="mt-0.5 text-body text-foreground">
                      {shop.phone}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-subtle-foreground">Login</p>
                    <div className="mt-0.5">
                      <ShopLoginIdentity shop={shop} />
                    </div>
                  </div>
                  <div>
                    <p className="text-subtle-foreground">Plan</p>
                    <div className="mt-0.5">
                      <PlanBadge
                        plan={shop.plan}
                        planExpiresAt={shop.planExpiresAt}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-subtle-foreground">Member since</p>
                    <div className="mt-0.5">
                      <MemberSince days={shop.memberSinceDays} />
                    </div>
                  </div>
                </div>

                {/* Mobile: dropdown (never inline on small screens) */}
                <ShopActionsDropdown
                  shop={shop}
                  togglingId={togglingId}
                  deletingId={deletingId}
                  onEdit={onEdit}
                  onToggleActive={onToggleActive}
                  onDelete={onDelete}
                  onSetPlan={onSetPlan}
                  onViewDetails={onViewDetails}
                  onMessage={onMessage}
                />
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  )
}