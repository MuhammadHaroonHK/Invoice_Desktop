import { z } from "zod"

export const SHOP_PAGE_SIZE = 6

export type ShopStatusFilter = "all" | "active" | "inactive"

export const shopStatusOptions: ReadonlyArray<{
  value: ShopStatusFilter
  label: string
}> = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
]

export interface ShopLogin {
  id: string
  username: string
  email: string
  name: string
}

export type PlanType = 'trial' | 'monthly' | 'six-months' | 'one-year' | 'lifetime'

export const PLAN_LABELS: Record<PlanType, string> = {
  trial: '7-Day Trial',
  monthly: 'Monthly',
  'six-months': '6 Months',
  'one-year': '1 Year',
  lifetime: 'Lifetime',
}

export interface ShopItem {
  id: string
  name: string
  address: string
  phone: string
  logoUrl: string | null
  isActive: boolean
  login: ShopLogin | null
  plan: PlanType | null
  planStartedAt: string | null
  planExpiresAt: string | null
  memberSinceDays: number
  createdAt: string
  updatedAt: string
}

export interface ShopCounts {
  all: number
  active: number
  inactive: number
}

export interface ShopListResult {
  items: ShopItem[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  counts: ShopCounts
}

export interface ShopListParams {
  q?: string
  status: ShopStatusFilter
  page: number
  pageSize: number
}

export interface ShopOverview {
  totals: {
    shops: number
    activeShops: number
    inactiveShops: number
    admins: number
    staff: number
  }
  recentShops: ShopItem[]
}

export const shopFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter a shop name with at least 2 characters.")
    .max(120, "Keep the shop name under 120 characters."),
  address: z
    .string()
    .trim()
    .max(200, "Keep the address under 200 characters."),
  phone: z
    .string()
    .trim()
    .min(3, "Enter a contact phone number.")
    .max(40, "Keep the phone number under 40 characters."),
  username: z
    .string()
    .trim()
    .min(3, "Enter a username with at least 3 characters.")
    .max(40, "Keep the username under 40 characters.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Use letters, numbers, dots, underscores or hyphens only.",
    ),
  email: z.email("Enter a valid email address.").max(254),
  logoUrl: z.string().url("Must be a valid URL.").nullable().optional(),
  logoPublicId: z.string().nullable().optional(),
  password: z
    .string()
    .max(72, "Keep the password under 72 characters.")
    .refine(
      (value) => value.length === 0 || value.length >= 8,
      "Password must be at least 8 characters.",
    ),
})

export type ShopFormValues = z.infer<typeof shopFormSchema>

export const emptyShopFormValues: ShopFormValues = {
  name: "",
  address: "",
  phone: "",
  username: "",
  email: "",
  password: "",
  logoUrl: null,
  logoPublicId: null,
}

export const shopPlanSchema = z.object({
  plan: z.enum(['trial', 'monthly', 'six-months', 'one-year', 'lifetime']),
})

export type ShopPlanValues = z.infer<typeof shopPlanSchema>
