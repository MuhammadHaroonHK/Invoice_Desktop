import { zodResolver } from "@hookform/resolvers/zod"
import { Info, X } from "lucide-react"
import { useEffect, useState } from "react"
import { Controller, useForm, type DefaultValues } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SelectField } from "@/components/ui/select-field"
import { Switch } from "@/components/ui/switch"
import { TextareaField } from "@/components/ui/textarea-field"
import { getFormErrorMessage } from "@/lib/http"

import {
  useCreateService,
  useUpdateService,
} from "../hooks/use-services"
import {
  serviceCategoryOptions,
  serviceFormSchema,
  serviceTypeOptions,
  type ServiceFormValues,
  type ServiceItem,
} from "../model/service"

interface ServiceFormDialogProps {
  open: boolean
  mode: "create" | "edit"
  service: ServiceItem | null
  onOpenChange: (open: boolean) => void
}

const emptyValues: DefaultValues<ServiceFormValues> = {
  name: "",
  description: "",
  category: "Service",
  type: "Service",
  unitPrice: undefined,
  isActive: true,
}

/**
 * Figma "Add / Edit service / item" modal. One component serves both modes:
 * the only differences are the heading copy, the primary action label and
 * whether the footer exposes the activation toggle.
 */
export function ServiceFormDialog({
  open,
  mode,
  service,
  onOpenChange,
}: ServiceFormDialogProps) {
  const createMutation = useCreateService()
  const updateMutation = useUpdateService()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: emptyValues,
  })

  const isPending = createMutation.isPending || updateMutation.isPending
  const isActive = watch("isActive")

  useEffect(() => {
    if (!open) return

    setFormError(null)

    if (mode === "edit" && service) {
      reset({
        name: service.name,
        description: service.description,
        category: service.category,
        type: service.type,
        unitPrice: service.unitPrice,
        isActive: service.isActive,
      })
    } else {
      reset(emptyValues)
    }
  }, [mode, open, reset, service])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    try {
      if (mode === "edit" && service) {
        const saved = await updateMutation.mutateAsync({
          id: service.id,
          values,
        })

        toast.success("Service / item updated", { description: saved.name })
      } else {
        const saved = await createMutation.mutateAsync(values)

        toast.success("Service / item added", {
          description: `${saved.name} is now available for invoices.`,
        })
      }

      onOpenChange(false)
    } catch (error) {
      setFormError(
        getFormErrorMessage(
          error,
          "We could not save this catalog item. Please try again.",
        ),
      )
    }
  })

  const editMode = mode === "edit" && service !== null
  const busy = isPending || isSubmitting

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] w-full flex-col gap-0 overflow-hidden rounded-[16px] border border-border bg-card p-0 shadow-[0_24px_48px_rgba(15,23,41,0.2)] ring-0 sm:max-w-[580px]"
      >
        <form
          noValidate
          onSubmit={onSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 sm:px-7 sm:pt-6 sm:pb-5">
            <div className="min-w-0">
              <DialogTitle className="text-h2 leading-[26px] text-foreground">
                {editMode ? "Edit service / item" : "Add service / item"}
              </DialogTitle>
              <DialogDescription className="mt-1 text-body text-muted-foreground">
                {editMode
                  ? "Update pricing and availability for this catalog entry."
                  : "Add a billable service or spare part to your catalog."}
              </DialogDescription>
            </div>

            <DialogClose asChild>
              <button
                type="button"
                aria-label="Close dialog"
                className="-mr-1 flex size-8 shrink-0 items-center justify-center rounded-md text-subtle-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
              >
                <X className="size-5" aria-hidden />
              </button>
            </DialogClose>
          </div>

          <div className="border-b border-border" />

          <div className="flex min-h-0 flex-1 flex-col gap-[18px] overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
            <Input
              label="Name"
              placeholder="e.g. Toner Refill – HP 85A"
              autoFocus
              disabled={busy}
              error={errors.name?.message}
              {...register("name")}
            />

            <div className="grid gap-[18px] sm:grid-cols-2 sm:gap-4">
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <SelectField
                    label="Category"
                    options={serviceCategoryOptions}
                    disabled={busy}
                    error={errors.category?.message}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              />
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <SelectField
                    label="Type"
                    options={serviceTypeOptions}
                    disabled={busy}
                    error={errors.type?.message}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              />
            </div>

            <Input
              label="Unit price (Rs)"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              placeholder="0"
              disabled={busy}
              error={errors.unitPrice?.message}
              {...register("unitPrice", { valueAsNumber: true })}
            />

            <TextareaField
              label="Description"
              placeholder="What does this cover?"
              rows={3}
              disabled={busy}
              error={errors.description?.message}
              {...register("description")}
            />

            <div className="flex items-start gap-3">
              <Switch
                id="service-active"
                size="lg"
                checked={isActive}
                disabled={busy}
                onCheckedChange={(checked) =>
                  setValue("isActive", checked, { shouldDirty: true })
                }
              />

              <div className="min-w-0">
                <Label
                  htmlFor="service-active"
                  className="text-body-medium leading-5 text-foreground"
                >
                  Active
                </Label>
                <p className="mt-0.5 text-caption text-muted-foreground">
                  Available for selection when creating invoices.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg bg-primary-subtle px-3.5 py-3">
              <Info
                className="mt-px size-4 shrink-0 text-primary"
                aria-hidden
              />
              <p className="text-caption leading-4 text-muted-foreground">
                Price and description changes only affect future invoices.
                Issued invoices keep their original values.
              </p>
            </div>

            {formError ? (
              <p
                role="alert"
                className="rounded-control bg-danger-surface px-3 py-2.5 text-caption text-danger"
              >
                {formError}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col gap-3 border-t border-border bg-muted px-5 py-4 sm:flex-row sm:items-center sm:px-7">
            {editMode ? (
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() =>
                  setValue("isActive", !isActive, { shouldDirty: true })
                }
                className="justify-start px-0 sm:justify-center sm:px-4"
              >
                {isActive ? "Deactivate" : "Activate"}
              </Button>
            ) : null}

            <div className="flex flex-col gap-3 sm:ml-auto sm:flex-row">
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
              </DialogClose>

              <Button
                type="submit"
                loading={busy}
                className="w-full sm:w-auto"
              >
                {editMode ? "Save changes" : "Add item"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
