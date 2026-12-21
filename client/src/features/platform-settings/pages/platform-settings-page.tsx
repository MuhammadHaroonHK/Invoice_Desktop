import { zodResolver } from "@hookform/resolvers/zod"
import { ExternalLink } from "lucide-react"
import { useEffect, useState } from "react"
import { useForm, type UseFormReturn } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { AccountSettingsSection } from "@/components/shared/account-settings-section"
import {
  LogoUploadField,
  type UploadedLogo,
} from "@/components/shared/logo-upload-field"
import { PasswordSettingsSection } from "@/components/shared/password-settings-section"
import { SettingsLoadError } from "@/components/shared/settings-load-error"
import { SettingsPageLayout } from "@/components/shared/settings-page-layout"
import { SettingsPageSkeleton } from "@/components/shared/settings-page-skeleton"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StatusBadge } from "@/components/ui/status-badge"
import { routes } from "@/config/routes"
import { useAuth } from "@/features/auth"
import { useBranding } from "@/features/branding"
import { getInitials } from "@/lib/format/name"
import { ApiError, getErrorMessage } from "@/lib/http"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { cloneDefaultPlatformPricing } from "@/lib/platform-pricing"
import { uploadImageRequest } from "@/lib/uploads"
import {
  accountFormSchema,
  passwordFormSchema,
  type AccountFormValues,
  type PasswordFormValues,
} from "@/lib/validation/account"

import {
  platformPaymentAccountFormSchema,
  platformPricingFormSchema,
  platformSettingsFormSchema,
  type PlatformPaymentAccountFormValues,
  type PlatformPricingFormValues,
  type PlatformSettings,
  type PlatformSettingsFormValues,
} from "../model/platform-settings"
import {
  useChangePlatformPassword,
  usePlatformSettings,
  useUpdatePlatformProfile,
  useUpdatePlatformSettings,
} from "../hooks/use-platform-settings"

function platformValues(
  platform: PlatformSettings,
): PlatformSettingsFormValues {
  return {
    name: platform.name,
    supportEmail: platform.supportEmail,
    supportPhone: platform.supportPhone,
    whatsappNumber: platform.whatsappNumber,
    address: platform.address,
    pricing: platform.pricing,
  }
}

type PlanKey = "monthly" | "sixMonths" | "oneYear" | "oneTime"

const planLabels: Record<PlanKey, string> = {
  monthly: "Monthly plan",
  sixMonths: "6-month plan",
  oneYear: "1-year plan",
  oneTime: "One-time plan",
}

function PlanPricingCard({
  form,
  planKey,
}: {
  form: UseFormReturn<PlatformPricingFormValues>
  planKey: PlanKey
}) {
  const errors = form.formState.errors[planKey]

  return (
    <div className="rounded-card border border-border bg-muted/35 p-4">
      <p className="text-overline text-subtle-foreground uppercase">
        {planLabels[planKey]}
      </p>

      <div className="mt-3 flex flex-col gap-4">
        <Input
          label="Plan name"
          error={errors?.name?.message}
          {...form.register(`${planKey}.name`)}
        />
        <Input
          label="Price"
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          error={errors?.price?.message}
          {...form.register(`${planKey}.price`, { valueAsNumber: true })}
        />
        <Input
          label="Billing period"
          placeholder="per month"
          error={errors?.period?.message}
          {...form.register(`${planKey}.period`)}
        />
        <Input
          label="Short description"
          error={errors?.description?.message}
          {...form.register(`${planKey}.description`)}
        />
      </div>
    </div>
  )
}

function PlatformIdentity({ platform }: { platform: PlatformSettings }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-h2 text-foreground">{platform.name}</h2>
        <p className="mt-1 text-caption text-muted-foreground">
          Platform settings · shown on the landing page, sign-in screen and
          administrator console.
        </p>
      </div>
      <StatusBadge status="active" label="Platform administrator" />
    </div>
  )
}

export function PlatformSettingsPage() {
  const { user, clearSession } = useAuth()
  const { branding } = useBranding()
  const navigate = useNavigate()
  const query = usePlatformSettings()
  const updatePlatform = useUpdatePlatformSettings()
  const updateProfile = useUpdatePlatformProfile()
  const changePassword = useChangePlatformPassword()

  const [logoValue, setLogoValue] = useState<string | null>(null)
  const [logoPublicId, setLogoPublicId] = useState<string | null>(null)

  useDocumentTitle(`Platform settings — ${branding.name}`)

  const platformForm = useForm<PlatformSettingsFormValues>({
    resolver: zodResolver(platformSettingsFormSchema),
    defaultValues: {
      name: "",
      supportEmail: "",
      supportPhone: "",
      whatsappNumber: "",
      address: "",
      pricing: cloneDefaultPlatformPricing(),
    },
  })

  const pricingForm = useForm<PlatformPricingFormValues>({
    resolver: zodResolver(platformPricingFormSchema),
    defaultValues: cloneDefaultPlatformPricing(),
  })

  const paymentAccountForm = useForm<PlatformPaymentAccountFormValues>({
    resolver: zodResolver(platformPaymentAccountFormSchema),
    defaultValues: {
      bankName: "",
      accountHolderName: "",
      accountNumber: "",
      iban: "",
      branchName: "",
      branchCode: "",
    },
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

  const platform = query.data

  useEffect(() => {
    if (!platform) return

    platformForm.reset(platformValues(platform))
    pricingForm.reset(platform.pricing)
    paymentAccountForm.reset(platform.paymentAccount)
    setLogoValue(platform.logoUrl)
    setLogoPublicId(null)
  }, [platform, platformForm, pricingForm, paymentAccountForm])

  useEffect(() => {
    if (!user) return

    accountForm.reset({
      name: user.name ?? "",
      username: user.username ?? "",
      email: user.email ?? "",
    })
  }, [user, accountForm])

  function resetPlatformForm() {
    if (!platform) return

    platformForm.reset(platformValues(platform))
    pricingForm.reset(platform.pricing)
    setLogoValue(platform.logoUrl)
    setLogoPublicId(null)
    platformForm.clearErrors()
    pricingForm.clearErrors()
  }

  async function handlePlatformSubmit(values: PlatformSettingsFormValues) {
    try {
      const saved = await updatePlatform.mutateAsync({
        ...values,
        logoUrl: logoValue,
        ...(logoValue === null
          ? { logoPublicId: null }
          : logoPublicId
            ? { logoPublicId }
            : {}),
      })

      platformForm.reset(platformValues(saved))
      pricingForm.reset(saved.pricing)
      setLogoValue(saved.logoUrl)
      setLogoPublicId(null)

      toast.success("Platform settings saved", {
        description:
          "Your platform name, logo, support details and landing page now use these settings.",
      })
    } catch (error) {
      toast.error("Could not save platform settings", {
        description: getErrorMessage(error),
      })
    }
  }

  async function handlePricingSubmit(values: PlatformPricingFormValues) {
    try {
      const saved = await updatePlatform.mutateAsync({ pricing: values })

      pricingForm.reset(saved.pricing)
      platformForm.reset(platformValues(saved))

      toast.success("Landing page pricing saved", {
        description:
          "The public pricing cards now show these plans and prices.",
      })
    } catch (error) {
      toast.error("Could not save landing page pricing", {
        description: getErrorMessage(error),
      })
    }
  }

  async function handlePaymentAccountSubmit(
    values: PlatformPaymentAccountFormValues,
  ) {
    try {
      const saved = await updatePlatform.mutateAsync({
        paymentAccount: values,
      })

      paymentAccountForm.reset(saved.paymentAccount)
      toast.success("Payment account saved", {
        description: "The platform payment account details have been updated.",
      })
    } catch (error) {
      toast.error("Could not save payment account", {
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
        description: "Your administrator sign-in details have been updated.",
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
        <SettingsPageSkeleton badgeWidth="w-36" headingWidth="w-44" />
      ) : query.isError || !platform ? (
        <SettingsLoadError
          title="Could not load platform settings"
          error={query.error}
          onRetry={() => {
            void query.refetch()
          }}
        />
      ) : (
        <>
          <PlatformIdentity platform={platform} />

          <section className="overflow-hidden surface-card">
            <div className="px-6 py-5">
              <h2 className="text-h2 text-foreground">Platform information</h2>
              <p className="mt-1 text-caption text-muted-foreground">
                This identity is shown on the sign-in screen, the administrator
                sidebar and the platform console.
              </p>
            </div>
            <div className="h-px w-full bg-border" aria-hidden />

            <form
              onSubmit={platformForm.handleSubmit(handlePlatformSubmit)}
              className="flex flex-col gap-5 p-6"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Input
                  label="Platform name"
                  placeholder="e.g. PrintFix"
                  autoComplete="organization"
                  error={platformForm.formState.errors.name?.message}
                  {...platformForm.register("name")}
                />
                <Input
                  label="Support email"
                  type="email"
                  placeholder="support@example.com"
                  autoComplete="email"
                  error={platformForm.formState.errors.supportEmail?.message}
                  {...platformForm.register("supportEmail")}
                />
              </div>

              <Input
                label="Support phone"
                placeholder="e.g. +92 300 1234567"
                autoComplete="tel"
                maxLength={11}
                inputMode="numeric"
                error={platformForm.formState.errors.supportPhone?.message}
                {...platformForm.register("supportPhone")}
              />
              <p className="-mt-2 text-caption text-muted-foreground">
                Visitors now contact the platform through the in-app chat. The
                support phone appears in the landing-page footer.
              </p>

              <Input
                label="Address"
                placeholder="Street, city"
                autoComplete="street-address"
                error={platformForm.formState.errors.address?.message}
                {...platformForm.register("address")}
              />

              <LogoUploadField
                value={logoValue}
                monogram={getInitials(platform.name)}
                disabled={updatePlatform.isPending}
                onUpload={uploadImageRequest}
                onChange={handleLogoChange}
              />

              <div className="flex items-start gap-2.5 rounded-control bg-primary-subtle px-3.5 py-3">
                <span className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border-2 border-primary text-[10px] font-bold text-primary">
                  i
                </span>
                <p className="text-caption text-muted-foreground">
                  Changes apply immediately to the landing page, sign-in screen,
                  sidebar and administrator console.
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t border-border pt-5">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={updatePlatform.isPending}
                  onClick={resetPlatformForm}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={updatePlatform.isPending}
                >
                  Save changes
                </Button>
              </div>
            </form>
          </section>

          <section className="overflow-hidden surface-card">
            <div className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-h2 text-foreground">
                  Landing page pricing
                </h2>
                <p className="mt-1 text-caption text-muted-foreground">
                  These plans and the free-trial length appear on the public
                  landing page. Checkout will be connected later.
                </p>
              </div>
              <Button asChild variant="secondary" size="sm">
                <a href={routes.home} target="_blank" rel="noreferrer">
                  <ExternalLink aria-hidden />
                  Preview
                </a>
              </Button>
            </div>
            <div className="h-px w-full bg-border" aria-hidden />

            <form
              onSubmit={pricingForm.handleSubmit(handlePricingSubmit)}
              className="flex flex-col gap-5 p-6"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Input
                  label="Currency symbol"
                  placeholder="Rs"
                  error={pricingForm.formState.errors.currency?.message}
                  {...pricingForm.register("currency")}
                />
                <Input
                  label="Free trial days"
                  type="number"
                  min={0}
                  max={365}
                  step={1}
                  inputMode="numeric"
                  helperText="Set to 0 to hide the free-trial message."
                  error={pricingForm.formState.errors.trialDays?.message}
                  {...pricingForm.register("trialDays", {
                    valueAsNumber: true,
                  })}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
                <PlanPricingCard form={pricingForm} planKey="monthly" />
                <PlanPricingCard form={pricingForm} planKey="sixMonths" />
                <PlanPricingCard form={pricingForm} planKey="oneYear" />
                <PlanPricingCard form={pricingForm} planKey="oneTime" />
              </div>

              <div className="flex justify-end border-t border-border pt-5">
                <Button
                  type="submit"
                  variant="primary"
                  loading={updatePlatform.isPending}
                >
                  Save pricing
                </Button>
              </div>
            </form>
          </section>

          <section className="overflow-hidden surface-card">
            <div className="px-6 py-5">
              <h2 className="text-h2 text-foreground">Payment account</h2>
              <p className="mt-1 text-caption text-muted-foreground">
                Store the platform bank account details for use in future
                payment and billing flows. These details are only available to
                platform administrators.
              </p>
            </div>
            <div className="h-px w-full bg-border" aria-hidden />

            <form
              onSubmit={paymentAccountForm.handleSubmit(
                handlePaymentAccountSubmit,
              )}
              className="flex flex-col gap-5 p-6"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Input
                  label="Bank name"
                  placeholder="e.g. HBL"
                  autoComplete="organization"
                  error={paymentAccountForm.formState.errors.bankName?.message}
                  {...paymentAccountForm.register("bankName")}
                />
                <Input
                  label="Account holder name"
                  placeholder="Name on the account"
                  autoComplete="name"
                  error={
                    paymentAccountForm.formState.errors.accountHolderName
                      ?.message
                  }
                  {...paymentAccountForm.register("accountHolderName")}
                />
                <Input
                  label="Account number"
                  autoComplete="off"
                  error={
                    paymentAccountForm.formState.errors.accountNumber?.message
                  }
                  {...paymentAccountForm.register("accountNumber")}
                />
                <Input
                  label="IBAN"
                  autoComplete="off"
                  error={paymentAccountForm.formState.errors.iban?.message}
                  {...paymentAccountForm.register("iban")}
                />
                <Input
                  label="Branch name"
                  autoComplete="off"
                  error={paymentAccountForm.formState.errors.branchName?.message}
                  {...paymentAccountForm.register("branchName")}
                />
                <Input
                  label="Branch code"
                  autoComplete="off"
                  error={paymentAccountForm.formState.errors.branchCode?.message}
                  {...paymentAccountForm.register("branchCode")}
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-border pt-5">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={updatePlatform.isPending}
                  onClick={() => {
                    paymentAccountForm.reset(platform.paymentAccount)
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={updatePlatform.isPending}
                >
                  Save payment account
                </Button>
              </div>
            </form>
          </section>

          <AccountSettingsSection
            title="Administrator account"
            description="Update the account you use to sign in to the platform console."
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
    </SettingsPageLayout>
  )
}
