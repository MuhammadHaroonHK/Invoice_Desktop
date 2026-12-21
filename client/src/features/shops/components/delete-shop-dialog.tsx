import { AlertTriangle } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getErrorMessage } from "@/lib/http"

import { useDeleteShop } from "../hooks/use-shops"
import type { ShopItem } from "../model/shop"

interface DeleteShopDialogProps {
  open: boolean
  shop: ShopItem | null
  onOpenChange: (open: boolean) => void
}

export function DeleteShopDialog({
  open,
  shop,
  onOpenChange,
}: DeleteShopDialogProps) {
  const deleteShop = useDeleteShop()

  async function handleDelete() {
    if (!shop) return

    try {
      await deleteShop.mutateAsync(shop.id)
      toast.success("Shop deleted", {
        description: `${shop.name} and all of its billing data were removed.`,
      })
      onOpenChange(false)
    } catch (error) {
      toast.error("Could not delete shop", {
        description: getErrorMessage(error),
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-danger-surface text-danger">
            <AlertTriangle className="size-5" aria-hidden />
          </div>
          <DialogTitle>Delete shop?</DialogTitle>
          <DialogDescription>
            This permanently deletes{" "}
            <span className="font-medium text-foreground">
              {shop?.name ?? "this shop"}
            </span>
            , its login, invoices, payments, and services. This cannot be
            undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <DialogClose asChild>
            <Button
              type="button"
              variant="secondary"
              disabled={deleteShop.isPending}
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="danger"
            onClick={() => {
              void handleDelete()
            }}
            disabled={deleteShop.isPending || !shop}
          >
            {deleteShop.isPending ? "Deleting…" : "Delete shop"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
