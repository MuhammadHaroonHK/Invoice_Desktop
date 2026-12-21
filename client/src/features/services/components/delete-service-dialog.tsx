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

import { useDeleteService } from "../hooks/use-services"
import type { ServiceItem } from "../model/service"

interface DeleteServiceDialogProps {
  open: boolean
  service: ServiceItem | null
  onOpenChange: (open: boolean) => void
}

export function DeleteServiceDialog({
  open,
  service,
  onOpenChange,
}: DeleteServiceDialogProps) {
  const deleteService = useDeleteService()

  async function handleDelete() {
    if (!service) return

    try {
      const deleted = await deleteService.mutateAsync(service.id)

      toast.success("Service / item deleted", {
        description: `${deleted.name} was removed from your catalog.`,
      })
      onOpenChange(false)
    } catch (error) {
      toast.error("Could not delete service / item", {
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
          <DialogTitle>Delete service / item?</DialogTitle>
          <DialogDescription>
            This permanently removes{" "}
            <span className="font-medium text-foreground">
              {service?.name ?? "this catalog entry"}
            </span>{" "}
            from your catalog. Invoices already issued keep their original lines
            and totals. This cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <DialogClose asChild>
            <Button
              type="button"
              variant="secondary"
              disabled={deleteService.isPending}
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
            loading={deleteService.isPending}
            disabled={!service}
          >
            {deleteService.isPending
              ? "Deleting service / item"
              : "Delete service / item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
