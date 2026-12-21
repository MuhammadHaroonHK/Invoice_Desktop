import { useDeferredValue, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { TablePagination } from "@/components/ui/table-pagination"
import { useBranding } from "@/features/branding"
import { getErrorMessage } from "@/lib/http"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"

import { DeleteServiceDialog } from "../components/delete-service-dialog"
import { ServiceFormDialog } from "../components/service-form-dialog"
import { ServicesTable } from "../components/services-table"
import { ServicesToolbar } from "../components/services-toolbar"
import {
  useServices,
  useSetServiceActive,
} from "../hooks/use-services"
import {
  SERVICE_PAGE_SIZE,
  type ServiceGroup,
  type ServiceItem,
  type ServiceStatusFilter,
} from "../model/service"

import { useAuth } from "@/features/auth"

type DialogState =
  | { mode: "create"; service: null }
  | { mode: "edit"; service: ServiceItem }
  | null

/**
 * Figma "03 – Services & Items".
 *
 * The toolbar, table and pagination read from `/api/services`; catalog writes
 * are admin-only on the server and hidden in the UI for staff accounts.
 */
export function ServicesPage() {
  const { branding } = useBranding()
  useDocumentTitle(`Services & Items — ${branding.name}`)

  const { user } = useAuth()
  const canManage = user?.role === "admin"

  const [searchParams, setSearchParams] = useSearchParams()
  const globalSearch = searchParams.get("q") ?? ""

  const [group, setGroup] = useState<ServiceGroup>("all")
  const [status, setStatus] = useState<ServiceStatusFilter>("all")
  const [search, setSearch] = useState("")
  const deferredSearch = useDeferredValue(search)
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<DialogState>(null)
  const [deleteTarget, setDeleteTarget] = useState<ServiceItem | null>(null)
  const [togglingId, setTogglingId] = useState<string | undefined>()

  const combinedSearch =
    [deferredSearch.trim(), globalSearch.trim()].filter(Boolean).join(" ") ||
    undefined

  const query = useServices({
    q: combinedSearch,
    group,
    status,
    page,
    pageSize: SERVICE_PAGE_SIZE,
  })

  const toggleMutation = useSetServiceActive()
  const data = query.data
  const currentPage = data?.page ?? page
  const errorMessage = query.error ? getErrorMessage(query.error) : undefined

  function handleGroupChange(value: ServiceGroup) {
    setGroup(value)
    setPage(1)
  }

  function handleStatusChange(value: ServiceStatusFilter) {
    setStatus(value)
    setPage(1)
  }

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  function clearFilters() {
    setSearch("")
    setGroup("all")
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

  async function handleToggle(item: ServiceItem) {
    setTogglingId(item.id)

    try {
      const saved = await toggleMutation.mutateAsync({
        id: item.id,
        isActive: !item.isActive,
      })

      toast.success(
        saved.isActive ? "Service / item activated" : "Service / item deactivated",
        {
          description: saved.name,
          action: {
            label: "Undo",
            onClick: () => {
              void toggleMutation.mutate({
                id: item.id,
                isActive: item.isActive,
              })
            },
          },
        },
      )
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setTogglingId(undefined)
    }
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-5 pb-8 sm:px-6 lg:px-8 lg:pt-7">
      <ServicesToolbar
        group={group}
        counts={
          data?.counts ?? { all: 0, services: 0, toner: 0, items: 0 }
        }
        search={search}
        status={status}
        canManage={canManage}
        onGroupChange={handleGroupChange}
        onSearchChange={handleSearchChange}
        onStatusChange={handleStatusChange}
        onAdd={() => setDialog({ mode: "create", service: null })}
      />

      <ServicesTable
        items={data?.items ?? []}
        canManage={canManage}
        isLoading={query.isPending}
        isFetching={query.isFetching}
        errorMessage={errorMessage}
        togglingId={togglingId}
        onEdit={(service) => setDialog({ mode: "edit", service })}
        onToggle={(item) => {
          void handleToggle(item)
        }}
        onDelete={setDeleteTarget}
        onRetry={() => {
          void query.refetch()
        }}
        onClearFilters={clearFilters}
      />

      {data && data.total > 0 && !errorMessage ? (
        <TablePagination
          appearance="outlined"
          page={currentPage}
          totalPages={data.totalPages}
          totalItems={data.total}
          pageSize={data.pageSize}
          onPageChange={setPage}
          itemLabel="item"
          ariaLabel="Services and items pagination"
        />
      ) : null}

      <ServiceFormDialog
        open={dialog !== null}
        mode={dialog?.mode ?? "create"}
        service={dialog?.service ?? null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      />

      <DeleteServiceDialog
        open={deleteTarget !== null}
        service={deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      />
    </div>
  )
}
