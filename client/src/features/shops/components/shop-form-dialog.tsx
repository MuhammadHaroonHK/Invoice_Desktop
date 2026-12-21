import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { LogoUploadField, type UploadedLogo } from "@/components/shared/logo-upload-field"
import { PasswordGenerator } from "@/components/shared/password-generator"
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
import { Input } from "@/components/ui/input"
import { TextareaField } from "@/components/ui/textarea-field"
import { getInitials } from "@/lib/format/name"
import { getErrorMessage } from "@/lib/http"
import { uploadImageRequest } from "@/lib/uploads"

import { useCreateShop, useUpdateShop } from "../hooks/use-shops"
import {
  emptyShopFormValues,
  shopFormSchema,
  type ShopFormValues,
  type ShopItem,
} from "../model/shop"

interface ShopFormDialogProps {
  open: boolean
  mode: "create" | "edit"
  shop: ShopItem | null
  onOpenChange: (open: boolean) => void
}

function valuesForShop(shop: ShopItem | null): ShopFormValues {
  if (!shop) return emptyShopFormValues

  return {
    name: shop.name,
    address: shop.address,
    phone: shop.phone,
    username: shop.login?.username ?? "",
    email: shop.login?.email ?? "",
    password: "",
    logoUrl: shop.logoUrl,
    logoPublicId: undefined,
  }
}

/**
 * Create/edit a shop and its owner login in one form. Creating a shop always
 * creates the login; editing can optionally reset its password.
 */
export function ShopFormDialog({
  open,
  mode,
  shop,
  onOpenChange,
}: ShopFormDialogProps) {
  const createShop = useCreateShop()
  const updateShop = useUpdateShop()
  const isPending = createShop.isPending || updateShop.isPending

  const [logoValue, setLogoValue] = useState<string | null>(null)
  const [logoPublicId, setLogoPublicId] = useState<string | null>(null)

  const form = useForm<ShopFormValues>({
    resolver: zodResolver(shopFormSchema),
    defaultValues: emptyShopFormValues,
  })

  useEffect(() => {
    if (!open) return

    form.reset(valuesForShop(shop))
    setLogoValue(shop?.logoUrl ?? null)
    setLogoPublicId(null)
    form.clearErrors()
  }, [form, open, shop])

  async function onSubmit(values: ShopFormValues) {
    if (mode === "create" && !values.password) {
      form.setError("password", {
        message: "Enter a password for the shop login.",
      })
      return
    }

    const payload: ShopFormValues = {
      ...values,
      logoUrl: logoValue,
      ...(logoValue === null
        ? { logoPublicId: null }
        : logoPublicId
          ? { logoPublicId }
          : {}),
    }

    try {
      if (mode === "create") {
        await createShop.mutateAsync(payload)
        toast.success("Shop created", {
          description: `${values.name} can now sign in with its own account.`,
        })
      } else if (shop) {
        await updateShop.mutateAsync({ id: shop.id, values: payload })
        toast.success("Shop updated", {
          description: `${values.name} has been updated.`,
        })
      }

      onOpenChange(false)
    } catch (error) {
      toast.error(
        mode === "create" ? "Could not create shop" : "Could not update shop",
        { description: getErrorMessage(error) },
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Add shop" : "Edit shop"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Create the shop and the administrator login it will use."
              : "Update shop details or reset the shop administrator login."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <Input
            label="Shop name"
            placeholder="e.g. PrintFix Repair Shop"
            autoComplete="organization"
            error={form.formState.errors.name?.message}
            {...form.register("name")}
          />

          <TextareaField
            label="Address"
            placeholder="Street, city"
            rows={2}
            error={form.formState.errors.address?.message}
            {...form.register("address")}
          />

          <Input
            label="Phone"
            placeholder="e.g. +92 300 1234567"
            autoComplete="tel"
            error={form.formState.errors.phone?.message}
            {...form.register("phone")}
          />

          <LogoUploadField
            value={logoValue}
            monogram={getInitials(form.watch("name") || "Shop")}
            disabled={isPending}
            onUpload={uploadImageRequest}
            onChange={(next: UploadedLogo | null) => {
              setLogoValue(next?.url ?? null)
              setLogoPublicId(next?.publicId ?? null)
            }}
          />

          <div className="border-t border-border pt-4">
            <p className="text-body-medium text-foreground">Shop login</p>
            <p className="mt-0.5 text-caption text-muted-foreground">
              This account is scoped to this shop only.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Username"
              placeholder="shop-name"
              autoComplete="username"
              error={form.formState.errors.username?.message}
              {...form.register("username")}
            />

            <Input
              label="Email"
              type="email"
              placeholder="shop@example.com"
              autoComplete="email"
              error={form.formState.errors.email?.message}
              {...form.register("email")}
            />
          </div>

          <Input
            label={mode === "create" ? "Password" : "New password"}
            type="password"
            placeholder={
              mode === "create" ? "At least 8 characters" : "Leave blank to keep current"
            }
            autoComplete="new-password"
            helperText={
              mode === "create"
                ? "The shop administrator uses this to sign in."
                : "Only fill this in to reset the shop password."
            }
            error={form.formState.errors.password?.message}
            {...form.register("password")}
          />
          <PasswordGenerator
            value={form.watch("password")}
            disabled={isPending}
            onGenerate={(password) => {
              form.setValue("password", password, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }}
          />

          <DialogFooter className="mt-2">
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending
                ? "Saving…"
                : mode === "create"
                  ? "Create shop"
                  : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
