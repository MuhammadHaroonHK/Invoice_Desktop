import { Calendar, Clock, CreditCard, Mail, MapPin, Phone, Store, User } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { StatusBadge } from "@/components/ui/status-badge"
import { formatDate } from "@/lib/format/date"

import { PLAN_LABELS, type ShopItem } from "../model/shop"

interface ShopDetailsDialogProps {
  open: boolean
  shop: ShopItem | null
  onOpenChange: (open: boolean) => void
}

function getDaysRemainingText(expiresAt: string | null, plan: string | null): string {
  if (plan === "lifetime") return "Lifetime (No expiry)"
  if (!expiresAt) return "N/A"
  
  const diffMs = Date.parse(expiresAt) - Date.now()
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
  
  if (days < 0) return `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`
  if (days === 0) return "Expires today"
  return `${days} day${days > 1 ? "s" : ""} remaining`
}

export function ShopDetailsDialog({ open, shop, onOpenChange }: ShopDetailsDialogProps) {
  if (!shop) return null

  const isExpired = shop.planExpiresAt ? Date.parse(shop.planExpiresAt) <= Date.now() : false
  const daysRemaining = getDaysRemainingText(shop.planExpiresAt, shop.plan)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Store className="size-5 text-primary" />
            {shop.name}
          </DialogTitle>
          <DialogDescription>
            Detailed shop info, registration timeline, and subscription status.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 text-body">
          {/* Status & Plan Summary */}
          <div className="grid grid-cols-2 gap-3 rounded-card border border-border bg-muted/40 p-3.5">
            <div>
              <p className="text-caption text-subtle-foreground">Status</p>
              <div className="mt-1">
                <StatusBadge status={shop.isActive ? "active" : "inactive"} />
              </div>
            </div>
            <div>
              <p className="text-caption text-subtle-foreground">Active Plan</p>
              <p className="mt-1 font-medium text-foreground">
                {shop.plan ? PLAN_LABELS[shop.plan] : "No active plan"}
                {isExpired && <span className="ml-1.5 text-caption text-danger">(Expired)</span>}
              </p>
            </div>
          </div>

          {/* Subscription & Timeline */}
          <div className="flex flex-col gap-2.5 rounded-card border border-border p-3.5">
            <div className="flex items-center gap-2 text-body-medium text-foreground font-medium">
              <CreditCard className="size-4 text-primary" />
              <span>Subscription & Usage Timeline</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-caption sm:grid-cols-2">
              <div>
                <p className="text-subtle-foreground flex items-center gap-1">
                  <Calendar className="size-3.5 text-muted-foreground" /> Plan Activated On
                </p>
                <p className="mt-0.5 text-foreground font-medium">
                  {shop.planStartedAt ? formatDate(shop.planStartedAt) : "N/A"}
                </p>
              </div>

              <div>
                <p className="text-subtle-foreground flex items-center gap-1">
                  <Calendar className="size-3.5 text-muted-foreground" /> Plan Expires On
                </p>
                <p className="mt-0.5 text-foreground font-medium">
                  {shop.plan === "lifetime"
                    ? "Never (Lifetime)"
                    : shop.planExpiresAt
                    ? formatDate(shop.planExpiresAt)
                    : "N/A"}
                </p>
                <span className="text-[11px] text-muted-foreground">({daysRemaining})</span>
              </div>

              <div>
                <p className="text-subtle-foreground flex items-center gap-1">
                  <Clock className="size-3.5 text-muted-foreground" /> Platform Registered
                </p>
                <p className="mt-0.5 text-foreground font-medium">
                  {formatDate(shop.createdAt)}
                </p>
              </div>

              <div>
                <p className="text-subtle-foreground flex items-center gap-1">
                  <Clock className="size-3.5 text-muted-foreground" /> Total Duration On Platform
                </p>
                <p className="mt-0.5 text-foreground font-medium">
                  {shop.memberSinceDays} day{shop.memberSinceDays === 1 ? "" : "s"}
                </p>
              </div>
            </div>
          </div>

          {/* Account Credentials & Contact */}
          <div className="flex flex-col gap-2.5 rounded-card border border-border p-3.5">
            <div className="flex items-center gap-2 text-body-medium text-foreground font-medium">
              <User className="size-4 text-primary" />
              <span>Account & Contact Info</span>
            </div>

            <div className="grid grid-cols-1 gap-2 text-caption sm:grid-cols-2">
              <div>
                <p className="text-subtle-foreground">Username</p>
                <p className="mt-0.5 text-foreground font-medium">{shop.login?.username ?? "N/A"}</p>
              </div>
              <div>
                <p className="text-subtle-foreground flex items-center gap-1">
                  <Mail className="size-3 text-muted-foreground" /> Email
                </p>
                <p className="mt-0.5 text-foreground font-medium truncate">{shop.login?.email ?? "N/A"}</p>
              </div>
              <div>
                <p className="text-subtle-foreground flex items-center gap-1">
                  <Phone className="size-3 text-muted-foreground" /> Phone
                </p>
                <p className="mt-0.5 text-foreground font-medium">{shop.phone || "N/A"}</p>
              </div>
              <div>
                <p className="text-subtle-foreground flex items-center gap-1">
                  <MapPin className="size-3 text-muted-foreground" /> Address
                </p>
                <p className="mt-0.5 text-foreground font-medium truncate">{shop.address || "No address on file"}</p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}