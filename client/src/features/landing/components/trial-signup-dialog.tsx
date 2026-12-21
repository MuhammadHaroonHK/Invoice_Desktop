import { zodResolver } from "@hookform/resolvers/zod"
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Copy,
  KeyRound,
  RefreshCw,
  Sparkles,
} from "lucide-react"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { LogoUploadField, type UploadedLogo } from "@/components/shared/logo-upload-field"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { TextareaField } from "@/components/ui/textarea-field"
import { routes } from "@/config/routes"
import { useAuth } from "@/features/auth"
import { useBranding } from "@/features/branding"
import { formatDate } from "@/lib/format/date"
import { getInitials } from "@/lib/format/name"
import { getFormErrorMessage } from "@/lib/http"
import { generatePassword } from "@/lib/password"
import {
  shopProfileFormSchema,
  type ShopProfileFormValues,
} from "@/lib/validation/shop"
import {
  signupAccountFormSchema,
  type SignupAccountFormValues,
} from "@/lib/validation/signup"

import { createTrialShop } from "../api/trial-signup.api"

interface TrialSignupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  trialDays: number
  onPurchaseReady?: () => void
}

type Step = "shop" | "account" | "success"

interface SignupSuccess {
  shopName: string
  trialEndsAt: string
  username: string
  password: string | null
  signedIn: boolean
}

const EMPTY_SHOP: ShopProfileFormValues = {
  name: "",
  phone: "",
  address: "",
}

const EMPTY_ACCOUNT: SignupAccountFormValues = {
  name: "",
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
}

/** The signup form collects the logo as a data URL and uploads it server-side. */
function previewLogo(dataUrl: string): Promise<UploadedLogo> {
  return Promise.resolve({ url: dataUrl, publicId: "" })
}

export function TrialSignupDialog({
  open,
  onOpenChange,
  trialDays,
  onPurchaseReady,
}: TrialSignupDialogProps) {
  const { login } = useAuth()
  const { platform } = useBranding()
  const navigate = useNavigate()

  const [step, setStep] = useState<Step>("shop")
  const [shopDraft, setShopDraft] = useState<ShopProfileFormValues | null>(null)
  const [logo, setLogo] = useState<UploadedLogo | null>(null)
  const [useGenerated, setUseGenerated] = useState(true)
  const [generatedPassword, setGeneratedPassword] = useState("")
  const [success, setSuccess] = useState<SignupSuccess | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const shopForm = useForm<ShopProfileFormValues>({
    resolver: zodResolver(shopProfileFormSchema),
    defaultValues: EMPTY_SHOP,
  })

  const accountForm = useForm<SignupAccountFormValues>({
    resolver: zodResolver(signupAccountFormSchema),
    defaultValues: EMPTY_ACCOUNT,
  })

  const shopName = shopForm.watch("name")

  useEffect(() => {
    if (!open) return

    setStep("shop")
    setShopDraft(null)
    setLogo(null)
    setUseGenerated(true)
    setGeneratedPassword("")
    setSuccess(null)
    setFormError(null)
    setIsSubmitting(false)
    shopForm.reset(EMPTY_SHOP)
    accountForm.reset(EMPTY_ACCOUNT)
  }, [open, shopForm, accountForm])

  function applyGeneratedPassword(password = generatePassword()) {
    setGeneratedPassword(password)
    accountForm.setValue("password", password, {
      shouldDirty: true,
      shouldValidate: true,
    })
    accountForm.setValue("confirmPassword", password, {
      shouldDirty: true,
      shouldValidate: true,
    })
    accountForm.clearErrors(["password", "confirmPassword"])
  }

  function chooseGeneratedPassword() {
    setUseGenerated(true)
    applyGeneratedPassword()
  }

  function chooseCustomPassword() {
    setUseGenerated(false)
    setGeneratedPassword("")
    accountForm.setValue("password", "", { shouldDirty: true })
    accountForm.setValue("confirmPassword", "", { shouldDirty: true })
    accountForm.clearErrors(["password", "confirmPassword"])
  }

  function handleOpenChange(next: boolean) {
    if (!next && isSubmitting) return
    onOpenChange(next)
  }

  function handleShopNext(values: ShopProfileFormValues) {
    setShopDraft(values)
    setFormError(null)
    setStep("account")

    if (useGenerated && !generatedPassword) {
      applyGeneratedPassword()
    }
  }

  function handleBack() {
    setFormError(null)
    setStep("shop")
  }

  async function handleAccountSubmit(values: SignupAccountFormValues) {
    if (!shopDraft) {
      setStep("shop")
      return
    }

    setFormError(null)
    setIsSubmitting(true)

    try {
      const created = await createTrialShop({
        shopName: shopDraft.name,
        shopPhone: shopDraft.phone,
        shopAddress: shopDraft.address,
        logoDataUrl: logo?.url ?? null,
        name: values.name,
        username: values.username,
        email: values.email,
        password: values.password,
      })

      let signedIn = false

      try {
        await login({
          identifier: values.username,
          password: values.password,
        })
        signedIn = true
      } catch {
        // The shop was created successfully. The success screen still shows the
        // sign-in details so the user can continue from the login page.
      }

      if (signedIn && onPurchaseReady) {
        toast.success("Your account is ready", {
          description: "Continue by submitting your payment details for review.",
        })
        onPurchaseReady()
        return
      }

      setSuccess({
        shopName: created.shop.name,
        trialEndsAt: created.shop.trialEndsAt,
        username: values.username,
        password: useGenerated ? generatedPassword : null,
        signedIn,
      })
      setStep("success")
      toast.success("Your free trial is ready")
    } catch (error) {
      setFormError(
        getFormErrorMessage(
          error,
          "We could not create your trial account. Please try again.",
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function copyPassword() {
    if (!success?.password) return

    try {
      await navigator.clipboard.writeText(success.password)
      toast.success("Password copied")
    } catch {
      toast.error("Could not copy the password. Select it and copy manually.")
    }
  }

  function continueToWorkspace() {
    handleOpenChange(false)
    navigate(success?.signedIn ? routes.dashboard : routes.login)
  }

  const dialogTitle =
    step === "success"
      ? "Your free trial is ready"
      : step === "account"
        ? "Create your sign-in"
        : "Start your free trial"

  const dialogDescription =
    step === "success"
      ? `We created ${success?.shopName ?? "your shop"} and started your ${trialDays}-day trial.`
      : step === "account"
        ? "Choose a password, then we will create your shop and sign you in."
        : `Tell us about your shop. You can edit these details later in Shop settings.`

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={!isSubmitting && step !== "success"}
        className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-0 sm:max-w-2xl"
      >
        <div className="border-b border-border bg-slate-950 px-5 py-5 text-white sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-white/10 text-emerald-300">
                <Sparkles className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-overline text-emerald-300 uppercase">
                  {trialDays}-day free trial
                </p>
                <p className="mt-1 truncate text-caption text-slate-400">
                  {platform.name} · no card required
                </p>
              </div>
            </div>
          </div>

          <DialogHeader className="mt-4 gap-1.5">
            <DialogTitle className="text-h1 text-white">
              {dialogTitle}
            </DialogTitle>
            <DialogDescription className="text-caption text-slate-300">
              {dialogDescription}
            </DialogDescription>
          </DialogHeader>
        </div>

        {step !== "success" ? (
          <div className="flex items-center gap-2 px-5 pt-5 text-caption sm:px-6">
            <span
              className={
                step === "shop"
                  ? "flex size-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground"
                  : "flex size-6 items-center justify-center rounded-full bg-success-surface text-[11px] font-semibold text-success"
              }
            >
              {step === "shop" ? "1" : <CheckCircle2 className="size-3.5" aria-hidden />}
            </span>
            <span className={step === "shop" ? "font-medium text-foreground" : "text-muted-foreground"}>
              Shop information
            </span>
            <span className="mx-1 h-px flex-1 bg-border" aria-hidden />
            <span
              className={
                step === "account"
                  ? "flex size-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground"
                  : "flex size-6 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground"
              }
            >
              2
            </span>
            <span className={step === "account" ? "font-medium text-foreground" : "text-muted-foreground"}>
              Account &amp; sign-in
            </span>
          </div>
        ) : null}

        {formError ? (
          <div className="mx-5 mt-5 rounded-control bg-danger-surface px-3.5 py-3 text-caption text-danger sm:mx-6">
            {formError}
          </div>
        ) : null}

        {step === "shop" ? (
          <form
            onSubmit={shopForm.handleSubmit(handleShopNext)}
            className="flex flex-col gap-5 p-5 sm:p-6"
          >
            <div className="flex items-center gap-2 text-caption-medium text-muted-foreground">
              <Building2 className="size-4 text-primary" aria-hidden />
              Shop information
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                label="Shop name"
                placeholder="e.g. Khan Repair"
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
              value={logo?.url ?? null}
              monogram={getInitials(shopName)}
              disabled={isSubmitting}
              onUpload={previewLogo}
              onChange={setLogo}
              successMessage="Logo ready"
              successDescription="It will be uploaded when your trial account is created."
            />

            <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" rightIcon={ArrowRight}>
                Next
              </Button>
            </div>
          </form>
        ) : null}

        {step === "account" ? (
          <form
            onSubmit={accountForm.handleSubmit(handleAccountSubmit)}
            className="flex flex-col gap-5 p-5 sm:p-6"
          >
            <div className="flex items-center gap-2 text-caption-medium text-muted-foreground">
              <KeyRound className="size-4 text-primary" aria-hidden />
              Account &amp; sign-in
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                label="Full name"
                placeholder="e.g. Ali Shah"
                autoComplete="name"
                error={accountForm.formState.errors.name?.message}
                {...accountForm.register("name")}
              />
              <Input
                label="Username"
                placeholder="e.g. ali.khan"
                autoComplete="username"
                error={accountForm.formState.errors.username?.message}
                {...accountForm.register("username")}
              />
            </div>

            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              error={accountForm.formState.errors.email?.message}
              {...accountForm.register("email")}
            />

            <div className="flex flex-col gap-2">
              <p className="text-caption-medium text-muted-foreground">
                Password
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={useGenerated}
                  onClick={chooseGeneratedPassword}
                  className={
                    useGenerated
                      ? "rounded-control border border-primary bg-primary-subtle p-3 text-left ring-1 ring-primary"
                      : "rounded-control border border-border bg-card p-3 text-left transition-colors hover:bg-muted"
                  }
                >
                  <span className="flex items-center gap-2 text-body-medium text-foreground">
                    <Sparkles className="size-4 text-primary" aria-hidden />
                    Generate for me
                  </span>
                  <span className="mt-1 block text-caption text-muted-foreground">
                    A strong password is created for you.
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={!useGenerated}
                  onClick={chooseCustomPassword}
                  className={
                    !useGenerated
                      ? "rounded-control border border-primary bg-primary-subtle p-3 text-left ring-1 ring-primary"
                      : "rounded-control border border-border bg-card p-3 text-left transition-colors hover:bg-muted"
                  }
                >
                  <span className="flex items-center gap-2 text-body-medium text-foreground">
                    <KeyRound className="size-4 text-primary" aria-hidden />
                    Choose my own
                  </span>
                  <span className="mt-1 block text-caption text-muted-foreground">
                    Enter a password you will remember.
                  </span>
                </button>
              </div>
            </div>

            {useGenerated ? (
              <div className="flex flex-col gap-3 rounded-control border border-border bg-muted/40 p-3.5">
                <Input
                  label="Generated password"
                  value={generatedPassword}
                  readOnly
                  autoComplete="new-password"
                  fieldClassName="font-mono text-caption"
                  helperText="Save this password. You will need it the next time you sign in."
                  endAdornment={
                    <button
                      type="button"
                      onClick={() => {
                        void copyPasswordValue(generatedPassword)
                      }}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      aria-label="Copy generated password"
                    >
                      <Copy className="size-3.5" aria-hidden />
                    </button>
                  }
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={RefreshCw}
                  onClick={() => applyGeneratedPassword()}
                  className="self-start"
                >
                  Generate another
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Input
                  label="Password"
                  type="password"
                  autoComplete="new-password"
                  error={accountForm.formState.errors.password?.message}
                  {...accountForm.register("password")}
                />
                <Input
                  label="Confirm password"
                  type="password"
                  autoComplete="new-password"
                  error={accountForm.formState.errors.confirmPassword?.message}
                  {...accountForm.register("confirmPassword")}
                />
              </div>
            )}

            <div className="rounded-control bg-primary-subtle px-3.5 py-3 text-caption text-muted-foreground">
              Your {trialDays}-day trial starts immediately. You will be signed in
              after your shop is created.
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                leftIcon={ArrowLeft}
                disabled={isSubmitting}
                onClick={handleBack}
              >
                Back
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={isSubmitting}
                rightIcon={ArrowRight}
              >
                Create account &amp; start trial
              </Button>
            </div>
          </form>
        ) : null}

        {step === "success" && success ? (
          <div className="flex flex-col gap-5 p-5 sm:p-6">
            <div className="flex flex-col items-center text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-success-surface text-success">
                <CheckCircle2 className="size-7" aria-hidden />
              </span>
              <h2 className="mt-4 text-h2 text-foreground">
                {success.shopName} is on board
              </h2>
              <p className="mt-1 max-w-md text-body text-muted-foreground">
                Your trial ends on {formatDate(success.trialEndsAt)}. You can
                change your shop details and password at any time in settings.
              </p>
            </div>

            <div className="rounded-control border border-border bg-muted/40 p-4">
              <div className="flex flex-col gap-3 text-body">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-muted-foreground">Username</span>
                  <span className="font-medium text-foreground">
                    {success.username}
                  </span>
                </div>
                <div className="h-px bg-border" aria-hidden />
                <div className="flex items-start justify-between gap-3">
                  <span className="text-muted-foreground">Password</span>
                  <span className="text-right font-medium text-foreground">
                    {success.password ? (
                      <code className="rounded bg-card px-2 py-1 font-mono text-caption">
                        {success.password}
                      </code>
                    ) : (
                      "The password you chose"
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
              {success.password ? (
                <Button
                  type="button"
                  variant="secondary"
                  leftIcon={Copy}
                  onClick={() => {
                    void copyPassword()
                  }}
                >
                  Copy password
                </Button>
              ) : null}
              <Button
                type="button"
                variant="primary"
                rightIcon={ArrowRight}
                onClick={continueToWorkspace}
              >
                {success.signedIn ? "Open dashboard" : "Go to sign in"}
              </Button>
            </div>

            {!success.signedIn ? (
              <p className="text-center text-caption text-muted-foreground">
                Your account was created, but automatic sign-in did not finish.
                Sign in with the credentials above.
              </p>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

async function copyPasswordValue(password: string) {
  if (!password) return

  try {
    await navigator.clipboard.writeText(password)
    toast.success("Password copied")
  } catch {
    toast.error("Could not copy the password. Select it and copy manually.")
  }
}
