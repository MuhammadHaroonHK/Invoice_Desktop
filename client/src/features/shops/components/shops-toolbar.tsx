import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { SearchInput } from "@/components/ui/search-input"
import { SelectField } from "@/components/ui/select-field"

import {
  shopStatusOptions,
  type ShopStatusFilter,
} from "../model/shop"

interface ShopsToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  status: ShopStatusFilter
  onStatusChange: (value: ShopStatusFilter) => void
  onAddShop: () => void
}

/**
 * Manage Shops toolbar: 320px search, 160px status filter, right-aligned
 * "Add shop" action. Stacks cleanly on phones.
 */
export function ShopsToolbar({
  search,
  onSearchChange,
  status,
  onStatusChange,
  onAddShop,
}: ShopsToolbarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <SearchInput
        aria-label="Search shops"
        placeholder="Search shops or usernames…"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        containerClassName="w-full sm:w-[320px]"
      />

      <SelectField
        aria-label="Filter shops by status"
        options={shopStatusOptions}
        value={status}
        onChange={(event) =>
          onStatusChange(event.target.value as ShopStatusFilter)
        }
        className="w-full sm:w-[160px]"
      />

      <Button
        type="button"
        variant="primary"
        onClick={onAddShop}
        className="w-full sm:ml-auto sm:w-[120px]"
      >
        <Plus aria-hidden />
        Add shop
      </Button>
    </div>
  )
}
