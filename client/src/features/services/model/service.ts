import { z } from "zod"

const SERVICE_CATEGORIES = [
  "Service",
  "Toner Refilling",
  "Service Charges",
  "New Item",
] as const

const SERVICE_TYPES = ["Service", "Refill", "Charge", "Sale"] as const

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number]
export type ServiceType = (typeof SERVICE_TYPES)[number]

export type ServiceGroup = "all" | "services" | "toner" | "items"
export type ServiceStatusFilter = "all" | "active" | "inactive"

export interface ServiceItem {
  id: string
  name: string
  description: string
  category: ServiceCategory
  type: ServiceType
  unitPrice: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface ServiceCounts {
  all: number
  services: number
  toner: number
  items: number
}

export interface ServiceListResult {
  items: ServiceItem[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  counts: ServiceCounts
}

export interface ServiceListParams {
  q?: string
  group: ServiceGroup
  status: ServiceStatusFilter
  page: number
  pageSize: number
}

/** Figma tabs: All, Services, Toner refilling, New items (sale). */
export const serviceGroupTabs: ReadonlyArray<{
  value: ServiceGroup
  label: string
}> = [
  { value: "all", label: "All" },
  { value: "services", label: "Services" },
  { value: "toner", label: "Toner refilling" },
  { value: "items", label: "New items (sale)" },
]

export const serviceCategoryOptions: ReadonlyArray<{
  value: ServiceCategory
  label: string
}> = SERVICE_CATEGORIES.map((value) => ({ value, label: value }))

export const serviceTypeOptions: ReadonlyArray<{
  value: ServiceType
  label: string
}> = SERVICE_TYPES.map((value) => ({ value, label: value }))

export const SERVICE_PAGE_SIZE = 10

export const serviceFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter a name with at least 2 characters.")
    .max(120, "Keep the name under 120 characters."),
  description: z
    .string()
    .trim()
    .max(300, "Keep the description under 300 characters."),
  category: z.enum(SERVICE_CATEGORIES),
  type: z.enum(SERVICE_TYPES),
  unitPrice: z
    .number({ error: "Enter a unit price." })
    .int("Use whole rupees.")
    .min(0, "Unit price cannot be negative.")
    .max(10_000_000, "Unit price is too large."),
  isActive: z.boolean(),
})

export type ServiceFormValues = z.infer<typeof serviceFormSchema>
