import { useDeferredValue, useEffect, useState } from "react"
import { AlertCircle, RefreshCw } from "lucide-react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { TablePagination } from "@/components/ui/table-pagination"
import { routes } from "@/config/routes"
import { useBranding } from "@/features/branding"
import { getErrorMessage } from "@/lib/http"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"

import { DeleteShopDialog } from "../components/delete-shop-dialog"
import { SetPlanDialog } from "../components/set-plan-dialog"
import { ShopDetailsDialog } from "../components/shop-details-dialog"
import { ShopFormDialog } from "../components/shop-form-dialog"
import { ShopsTable } from "../components/shops-table"
import { ShopsToolbar } from "../components/shops-toolbar"
import {
  useSetShopActive,
  useShops,
} from "../hooks/use-shops"
import {
  SHOP_PAGE_SIZE,
  type ShopItem,
  type ShopStatusFilter,
} from "../model/shop"

type DialogState =
  | { mode: "create"; shop: null }
  | { mode: "edit"; shop: ShopItem }
  | null

/**
 * Platform-admin "Manage shops" screen.
 *
 * Desktop matches the Figma table (1128px content, 44px header, 88px rows,
 * six rows per page); below `xl` the same records become cards.
 */
export function ManageShopsPage() {
  const { branding } = useBranding()
  useDocumentTitle(`Manage shops — ${branding.name}`)

  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const globalSearch = searchParams.get("q") ?? ""

  const [search, setSearch] = useState("")
  const deferredSearch = useDeferredValue(search)
  const [status, setStatus] = useState<ShopStatusFilter>("all")
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<DialogState>(null)
  const [deleteTarget, setDeleteTarget] = useState<ShopItem | null>(null)
  const [planTarget, setPlanTarget] = useState<ShopItem | null>(null)
  const [detailsTarget, setDetailsTarget] = useState<ShopItem | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const combinedSearch =
    [deferredSearch.trim(), globalSearch.trim()].filter(Boolean).join(" ") ||
    undefined

  // A top-bar search change is a new result set; never keep a stale page index.
  useEffect(() => {
    setPage(1)
  }, [globalSearch])

  const query = useShops({
    q: combinedSearch,
    status,
    page,
    pageSize: SHOP_PAGE_SIZE,
  })
  const toggleMutation = useSetShopActive()

  const data = query.data
  const currentPage = data?.page ?? page
  const errorMessage = query.error ? getErrorMessage(query.error) : undefined

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleStatusChange(value: ShopStatusFilter) {
    setStatus(value)
    setPage(1)
  }

  function clearFilters() {
    setSearch("")
    setStatus("all")
    setPage(1)

    if (globalSearch) {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.delete("q")
          return next
        },
        { replace: true },
      )
    }
  }

  async function handleToggle(shop: ShopItem) {
    setTogglingId(shop.id)

    try {
      const saved = await toggleMutation.mutateAsync({
        id: shop.id,
        isActive: !shop.isActive,
      })

      toast.success(
        saved.isActive ? "Shop activated" : "Shop deactivated",
        {
          description: saved.isActive
            ? `${saved.name} can sign in again.`
            : `${saved.name} and its users are signed out immediately.`,
          action: {
            label: "Undo",
            onClick: () => {
              void toggleMutation.mutate({
                id: shop.id,
                isActive: shop.isActive,
              })
            },
          },
        },
      )
    } catch (error) {
      toast.error("Could not change shop status", {
        description: getErrorMessage(error),
      })
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-5 pb-8 sm:px-6 lg:px-8 lg:pt-7">
      <ShopsToolbar
        search={search}
        status={status}
        onSearchChange={handleSearchChange}
        onStatusChange={handleStatusChange}
        onAddShop={() => setDialog({ mode: "create", shop: null })}
      />

      {errorMessage ? (
        <div className="flex flex-col gap-3 rounded-card border border-danger/20 bg-danger-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 size-5 shrink-0 text-danger"
              aria-hidden
            />
            <div>
              <p className="text-body-medium text-danger">
                Could not load shops
              </p>
              <p className="mt-0.5 text-caption text-danger/90">
                {errorMessage}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              void query.refetch()
            }}
          >
            <RefreshCw aria-hidden />
            Try again
          </Button>
        </div>
      ) : (
        <ShopsTable
          shops={data?.items ?? []}
          isLoading={query.isPending}
          togglingId={togglingId}
          onEdit={(shop) => setDialog({ mode: "edit", shop })}
          onToggleActive={(shop) => {
            void handleToggle(shop)
          }}
          onDelete={(shop) => setDeleteTarget(shop)}
          onSetPlan={(shop) => setPlanTarget(shop)}
          onViewDetails={(shop) => setDetailsTarget(shop)}
          onMessage={(shop) => {
            navigate(
              `${routes.adminSupport}?shop=${encodeURIComponent(shop.id)}`,
            )
          }}
          onClearFilters={clearFilters}
        />
      )}

      {data && data.total > 0 && !errorMessage ? (
        <TablePagination
          appearance="outlined"
          page={currentPage}
          totalPages={data.totalPages}
          totalItems={data.total}
          pageSize={data.pageSize}
          onPageChange={setPage}
          itemLabel="shop"
          ariaLabel="Shops pagination"
          summarySuffix={`· ${data.counts.active} active · ${data.counts.inactive} inactive`}
        />
      ) : null}

      <ShopFormDialog
        open={dialog !== null}
        mode={dialog?.mode ?? "create"}
        shop={dialog?.shop ?? null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      />

      <DeleteShopDialog
        open={deleteTarget !== null}
        shop={deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      />

      <SetPlanDialog
        open={planTarget !== null}
        shop={planTarget}
        onOpenChange={(open) => {
          if (!open) setPlanTarget(null)
        }}
      />

      <ShopDetailsDialog
        open={detailsTarget !== null}
        shop={detailsTarget}
        onOpenChange={(open) => {
          if (!open) setDetailsTarget(null)
        }}
      />
    </div>
  )
}