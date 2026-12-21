import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { SearchInput } from "@/components/ui/search-input"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import { SelectField } from "@/components/ui/select-field"

import {
  serviceGroupTabs,
  type ServiceCounts,
  type ServiceGroup,
  type ServiceStatusFilter,
} from "../model/service"

const statusOptions = [
  { value: "all", label: "Status: All" },
  { value: "active", label: "Status: Active" },
  { value: "inactive", label: "Status: Inactive" },
]

interface ServicesToolbarProps {
  group: ServiceGroup
  counts: ServiceCounts
  search: string
  status: ServiceStatusFilter
  canManage: boolean
  onGroupChange: (group: ServiceGroup) => void
  onSearchChange: (search: string) => void
  onStatusChange: (status: ServiceStatusFilter) => void
  onAdd: () => void
}

/**
 * Figma catalog toolbar: segmented category tabs, search, status filter and
 * the admin-only "Add service / item" action. Below the 1440px frame the
 * controls wrap onto a second row instead of compressing the table.
 */
export function ServicesToolbar({
  group,
  counts,
  search,
  status,
  canManage,
  onGroupChange,
  onSearchChange,
  onStatusChange,
  onAdd,
}: ServicesToolbarProps) {
  const tabs = serviceGroupTabs.map((tab) => ({
    ...tab,
    count: counts[tab.value],
  }))

  return (
    <div className="flex flex-col gap-3 3xl:flex-row 3xl:items-center">
      <SegmentedTabs
        items={tabs}
        value={group}
        onChange={onGroupChange}
        ariaLabel="Filter catalog by category"
        className="max-w-full 3xl:shrink-0"
      />

      <div className="flex flex-wrap items-center gap-3 3xl:min-w-0 3xl:flex-1 3xl:flex-nowrap">
        <SearchInput
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search items…"
          aria-label="Search services and items"
          containerClassName="w-full shrink-0 rounded-control border border-border-strong bg-card sm:w-[230px] 3xl:w-[230px]"
        />

        <SelectField
          value={status}
          onChange={(event) =>
            onStatusChange(event.target.value as ServiceStatusFilter)
          }
          options={statusOptions}
          aria-label="Filter by status"
          className="w-full shrink-0 sm:w-[150px]"
        />

        {canManage ? (
          <Button
            type="button"
            leftIcon={Plus}
            onClick={onAdd}
            className="w-full sm:ml-auto sm:w-auto 3xl:ml-auto"
          >
            Add service / item
          </Button>
        ) : null}
      </div>
    </div>
  )
}
