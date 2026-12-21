import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { AccountSettingsSection } from "@/components/shared/account-settings-section"
import { LogoUploadField, type UploadedLogo } from "@/components/shared/logo-upload-field"
import { PasswordSettingsSection } from "@/components/shared/password-settings-section"
import { SettingsLoadError } from "@/components/shared/settings-load-error"
import { SettingsPageLayout } from "@/components/shared/settings-page-layout"
import { SettingsPageSkeleton } from "@/components/shared/settings-page-skeleton"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StatusBadge } from "@/components/ui/status-badge"
import { TextareaField } from "@/components/ui/textarea-field"
import { routes } from "@/config/routes"
import { useAuth } from "@/features/auth"
import { useBranding } from "@/features/branding"
import { isDesktopRuntime } from "@/lib/desktop"
import { ApiError, getErrorMessage } from "@/lib/http"
import { getInitials } from "@/lib/format/name"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { uploadImageRequest } from "@/lib/uploads"
import {
  accountFormSchema,
  passwordFormSchema,
  type AccountFormValues,
  type PasswordFormValues,
} from "@/lib/validation/account"
import {
  shopProfileFormSchema,
  type ShopProfileFormValues,
} from "@/lib/validation/shop"

import type { ShopSettings } from "../model/shop-settings"
import {
  useChangePassword,
  useShopSettings,
  useUpdateProfile,
  useUpdateShopSettings,
} from "../hooks/use-shop-settings"

function shopValues(shop: ShopSettings): ShopProfileFormValues {
  return {
    name: shop.name,
    phone: shop.phone,
    address: shop.address,
  }
}

function ShopIdentity({ shop }: { shop: ShopSettings }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-h2 text-foreground">{shop.name}</h2>
        <p className="mt-1 text-caption text-muted-foreground">
          Shop settings · this information appears on every invoice and PDF.
        </p>
      </div>
      <StatusBadge status={shop.isActive ? "active" : "inactive"} />
    </div>
  )
}

export function ShopSettingsPage() {
  const { user, clearSession } = useAuth()
  const { branding } = useBranding()
  const navigate = useNavigate()
  const query = useShopSettings()
  const updateShop = useUpdateShopSettings()
  const updateProfile = useUpdateProfile()
  const changePassword = useChangePassword()
  const desktop = isDesktopRuntime()

  const [logoValue, setLogoValue] = useState<string | null>(null)
  const [logoPublicId, setLogoPublicId] = useState<string | null>(null)

  useDocumentTitle(`Shop settings — ${branding.name}`)

  const shopForm = useForm<ShopProfileFormValues>({
    resolver: zodResolver(shopProfileFormSchema),
    defaultValues: { name: "", phone: "", address: "" },
  })

  const accountForm = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: {
      name: user?.name ?? "",
      username: user?.username ?? "",
      email: user?.email ?? "",
    },
  })

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  })

  const shop = query.data

  useEffect(() => {
    if (!shop) return

    shopForm.reset(shopValues(shop))
    setLogoValue(shop.logoUrl)
    setLogoPublicId(null)
  }, [shop, shopForm])

  useEffect(() => {
    if (!user) return

    accountForm.reset({
      name: user.name ?? "",
      username: user.username ?? "",
      email: user.email ?? "",
    })
  }, [user, accountForm])

  function resetShopForm() {
    if (!shop) return

    shopForm.reset(shopValues(shop))
    setLogoValue(shop.logoUrl)
    setLogoPublicId(null)
    shopForm.clearErrors()
  }

  async function handleShopSubmit(values: ShopProfileFormValues) {
    try {
      const saved = await updateShop.mutateAsync({
        ...values,
        logoUrl: logoValue,
        ...(logoValue === null
          ? { logoPublicId: null }
          : logoPublicId
            ? { logoPublicId }
            : {}),
      })

      shopForm.reset(shopValues(saved))
      setLogoValue(saved.logoUrl)
      setLogoPublicId(null)

      toast.success("Shop settings saved", {
        description:
          "Your shop name, contact details and logo now appear across the workspace and invoices.",
      })
    } catch (error) {
      toast.error("Could not save shop settings", {
        description: getErrorMessage(error),
      })
    }
  }

  async function handleAccountSubmit(values: AccountFormValues) {
    try {
      const updated = await updateProfile.mutateAsync(values)
      accountForm.reset({
        name: updated.name,
        username: updated.username,
        email: updated.email,
      })
      toast.success("Account updated", {
        description: "Your sign-in details have been updated.",
      })
    } catch (error) {
      toast.error("Could not update your account", {
        description: getErrorMessage(error),
      })
    }
  }

  async function handlePasswordSubmit(values: PasswordFormValues) {
    try {
      await changePassword.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })

      toast.success("Password updated", {
        description: "Sign in again with your new password.",
      })
      passwordForm.reset()
      clearSession()
      navigate(routes.login, { replace: true })
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.code === "INVALID_CURRENT_PASSWORD"
      ) {
        passwordForm.setError("currentPassword", {
          message: error.message,
        })
        return
      }

      toast.error("Could not update your password", {
        description: getErrorMessage(error),
      })
    }
  }

  function handleLogoChange(next: UploadedLogo | null) {
    setLogoValue(next?.url ?? null)
    setLogoPublicId(next?.publicId ?? null)
  }

  return (
    <SettingsPageLayout>
      {query.isPending ? (
        <SettingsPageSkeleton badgeWidth="w-16" />
      ) : query.isError || !shop ? (
        <SettingsLoadError
          title="Could not load shop settings"
          error={query.error}
          onRetry={() => {
            void query.refetch()
          }}
        />
      ) : (
        <>
          <ShopIdentity shop={shop} />

          <section className="overflow-hidden surface-card">
            <div className="px-6 py-5">
              <h2 className="text-h2 text-foreground">Shop information</h2>
              <p className="mt-1 text-caption text-muted-foreground">
                These details are shown on your dashboard, invoices and
                downloaded PDFs.
              </p>
            </div>
            <div className="h-px w-full bg-border" aria-hidden />

            <form
              onSubmit={shopForm.handleSubmit(handleShopSubmit)}
              className="flex flex-col gap-5 p-6"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Input
                  label="Shop name"
                  placeholder="e.g. PrintFix Repair Shop"
                  autoComplete="organization"
                  error={shopForm.formState.errors.name?.message}
                  {...shopForm.register("name")}
                />
                <Input
                  label="Phone"
                  placeholder="e.g. +92 300 1234567"
                  autoComplete="tel"
                  error={shopForm.formState.errors.phone?.message}
                  {...shopForm.register("phone")}
                />
              </div>

              <TextareaField
                label="Address"
                placeholder="Street, city"
                rows={3}
                error={shopForm.formState.errors.address?.message}
                {...shopForm.register("address")}
              />

              <LogoUploadField
                value={logoValue}
                monogram={getInitials(shop.name)}
                disabled={updateShop.isPending}
                onUpload={uploadImageRequest}
                onChange={handleLogoChange}
              />

              <div className="flex items-start gap-2.5 rounded-control bg-primary-subtle px-3.5 py-3">
                <span className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border-2 border-primary text-[10px] font-bold text-primary">
                  i
                </span>
                <p className="text-caption text-muted-foreground">
                  Changes apply immediately everywhere this shop is shown. Issued
                  invoice line items and prices never change.
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t border-border pt-5">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={updateShop.isPending}
                  onClick={resetShopForm}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={updateShop.isPending}
                >
                  Save changes
                </Button>
              </div>
            </form>
          </section>

          {desktop ? null : (
            <>
              <AccountSettingsSection
                title="Account & sign-in"
                description="Update the administrator account you use to sign in to this shop."
                form={accountForm}
                isPending={updateProfile.isPending}
                onSubmit={handleAccountSubmit}
              />

              <PasswordSettingsSection
                form={passwordForm}
                isPending={changePassword.isPending}
                onSubmit={handlePasswordSubmit}
              />
            </>
          )}
        </>
      )}
    </SettingsPageLayout>
  )
}
