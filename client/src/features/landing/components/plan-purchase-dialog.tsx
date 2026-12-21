import { useMutation, useQuery } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  Banknote,
  CheckCircle2,
  ClipboardList,
  ImagePlus,
  QrCode,
  X,
} from "lucide-react"
import { useEffect, useRef, useState, type ChangeEvent } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import { getErrorMessage } from "@/lib/http"
import {
  formatPlanPrice,
  type PlatformPlanPricing,
} from "@/lib/platform-pricing"
import { useAuth } from "@/features/auth"
import {
  planPaymentFormSchema,
  type PlanPaymentFormValues,
  type PlanPaymentKey,
} from "@/lib/plan-payment"
import { submitPlanPaymentRequest } from "@/lib/plan-payments-api"

import { fetchPlatformPaymentAccount } from "../api/platform-payment-account.api"

const MAX_SCREENSHOT_BYTES = 2.5 * 1024 * 1024
const ACCEPTED_SCREENSHOT_TYPES = ["image/png", "image/jpeg", "image/webp"]

/**
 * Static QR images live in the client `public/payment` folder. Replace the
 * image files there (keeping these exact names) to update the QR codes.
 */
const PAYMENT_QR_METHODS = [
  {
    value: "easypaisa",
    label: "Easypaisa",
    imageSrc: "/payment/easypaisa-qr.jpeg",
    helper:
      "Open Easypaisa, tap Scan QR, then enter the amount shown above.",
  },
  {
    value: "jazzcash",
    label: "JazzCash",
    imageSrc: "/payment/jazzcash-qr.jpeg",
    helper:
      "Open JazzCash, tap Scan QR, then enter the amount shown above.",
  },
] as const

type PaymentQrMethod = (typeof PAYMENT_QR_METHODS)[number]
type PaymentQrMethodKey = PaymentQrMethod["value"]

interface PlanPurchaseDialogProps {
  selection: { key: PlanPaymentKey; plan: PlatformPlanPricing } | null
  currency: string
  onOpenChange: (open: boolean) => void
}

export function PlanPurchaseDialog({
  selection,
  currency,
  onOpenChange,
}: PlanPurchaseDialogProps) {
  const { user } = useAuth()
  const plan = selection?.plan ?? null
  const currentPlanExpiresAt = user?.planExpiresAt ?? user?.trialEndsAt
  const currentPlanActive = Boolean(
    user?.plan === "lifetime" ||
      (currentPlanExpiresAt &&
        Date.parse(currentPlanExpiresAt) > Date.now()),
  )
  const [isReadingScreenshot, setIsReadingScreenshot] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [qrMethod, setQrMethod] = useState<PaymentQrMethodKey>("easypaisa")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const accountQuery = useQuery({
    queryKey: ["platform-payment-account"],
    queryFn: fetchPlatformPaymentAccount,
    enabled: Boolean(plan),
    staleTime: 5 * 60_000,
  })
  const form = useForm<PlanPaymentFormValues>({
    resolver: zodResolver(planPaymentFormSchema),
    defaultValues: {
      bankName: "",
      accountHolderName: "",
      accountNumber: "",
      iban: "",
      transactionReference: "",
      screenshotDataUrl: "",
    },
  })
  const submitMutation = useMutation({
    mutationFn: ({
      planKey,
      values,
    }: {
      planKey: PlanPaymentKey
      values: PlanPaymentFormValues
    }) => submitPlanPaymentRequest(planKey, values),
  })
  const screenshotDataUrl = form.watch("screenshotDataUrl")
  const resetForm = form.reset

  useEffect(() => {
    if (!selection) return

    resetForm({
      bankName: "",
      accountHolderName: "",
      accountNumber: "",
      iban: "",
      transactionReference: "",
      screenshotDataUrl: "",
    })
    setSubmitted(false)
    setQrMethod("easypaisa")
  }, [selection, resetForm])

  const account = accountQuery.data
  const accountDetails = account
    ? [
        ["Bank", account.bankName],
        ["Account holder", account.accountHolderName],
        ["Account number", account.accountNumber],
        ["IBAN", account.iban],
        ["Branch", account.branchName],
        ["Branch code", account.branchCode],
      ].filter(([, value]) => value)
    : []
  const hasPaymentDetails = Boolean(
    account?.bankName &&
      account.accountHolderName &&
      (account.accountNumber || account.iban),
  )

  async function handleScreenshotChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    if (!ACCEPTED_SCREENSHOT_TYPES.includes(file.type)) {
      form.setValue("screenshotDataUrl", "", { shouldValidate: true })
      form.setError("screenshotDataUrl", {
        message: "Choose a PNG, JPEG or WebP screenshot.",
      })
      return
    }

    if (file.size > MAX_SCREENSHOT_BYTES) {
      form.setValue("screenshotDataUrl", "", { shouldValidate: true })
      form.setError("screenshotDataUrl", {
        message: "The screenshot must be under 2.5 MB.",
      })
      return
    }

    setIsReadingScreenshot(true)

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          if (typeof reader.result === "string") resolve(reader.result)
          else reject(new Error("Could not read the selected screenshot."))
        }
        reader.onerror = () =>
          reject(new Error("Could not read the selected screenshot."))
        reader.readAsDataURL(file)
      })
      form.setValue("screenshotDataUrl", dataUrl, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      })
    } catch (error) {
      form.setError("screenshotDataUrl", {
        message: getErrorMessage(error, "Could not read the screenshot."),
      })
    } finally {
      setIsReadingScreenshot(false)
    }
  }

  async function handleSubmit(values: PlanPaymentFormValues) {
    if (!selection) return

    try {
      await submitMutation.mutateAsync({
        planKey: selection.key,
        values,
      })
      setSubmitted(true)
      toast.success("Payment submitted", {
        description:
          "The administrator will review your payment and activate your plan if it is approved.",
      })
    } catch (error) {
      toast.error("Could not submit payment", {
        description: getErrorMessage(error),
      })
    }
  }

  const isSubmitting = submitMutation.isPending
  const selectedQrMethod =
    PAYMENT_QR_METHODS.find((method) => method.value === qrMethod) ??
    PAYMENT_QR_METHODS[0]

  return (
    <Dialog
      open={Boolean(plan)}
      onOpenChange={(open) => {
        if (!open) onOpenChange(false)
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary-subtle text-primary">
            <Banknote className="size-5" aria-hidden />
          </div>
          <DialogTitle>
            {currentPlanActive ? "Upgrade to" : "Buy"} {plan?.name} plan
          </DialogTitle>
          <DialogDescription>
            Send the required amount to the platform account below. The
            administrator will verify your payment manually before activating
            the selected plan.
            {currentPlanActive
              ? " Your current access will remain unchanged while the payment is reviewed."
              : ""}
          </DialogDescription>
        </DialogHeader>

        {plan ? (
          <div className="rounded-xl border border-border bg-muted/35 p-4">
            <p className="text-caption text-muted-foreground">Amount to pay</p>
            <p className="mt-1 text-xl font-semibold text-foreground">
              {formatPlanPrice(currency, plan.price)}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {plan.period}
              </span>
            </p>
          </div>
        ) : null}

        <section aria-live="polite">
          <h3 className="text-body-medium text-foreground">
            Platform bank account
          </h3>

          <div className="mt-3 rounded-xl border border-border bg-muted/35 p-4">
            <p className="text-caption text-muted-foreground">
              Fastest way to pay
            </p>
            <div className="mt-2">
              <SegmentedTabs
                items={PAYMENT_QR_METHODS}
                value={qrMethod}
                onChange={setQrMethod}
                ariaLabel="Choose a mobile wallet for the QR code"
              />
            </div>
            <div className="mt-3 rounded-xl border border-border bg-card p-4">
              <PaymentQrCodePanel method={selectedQrMethod} />
            </div>
            <p className="mt-3 text-caption text-muted-foreground">
              Verify the account title in your app before confirming the
              payment.
            </p>
          </div>

          <p className="mt-4 text-caption-medium text-muted-foreground">
            Or transfer to the bank account below
          </p>

          {accountQuery.isPending ? (
            <p className="mt-2 text-caption text-muted-foreground">
              Loading payment account details...
            </p>
          ) : accountQuery.isError ? (
            <div className="mt-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
              <p className="text-caption text-destructive">
                Could not load payment account details:{" "}
                {getErrorMessage(accountQuery.error)}
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => {
                  void accountQuery.refetch()
                }}
              >
                Try again
              </Button>
            </div>
          ) : accountDetails.length > 0 ? (
            <dl className="mt-2 divide-y divide-border rounded-xl border border-border px-4">
              {accountDetails.map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4"
                >
                  <dt className="text-caption text-muted-foreground">
                    {label}
                  </dt>
                  <dd className="break-all text-caption-medium text-foreground sm:text-right">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 rounded-xl border border-warning/30 bg-warning-surface p-3 text-caption text-warning-foreground">
              Payment account details have not been set up yet. Please contact
              the administrator before sending money.
            </p>
          )}
        </section>

        {accountQuery.isSuccess && hasPaymentDetails ? (
          submitted ? (
            <section
              role="status"
              className="flex items-start gap-3 rounded-xl border border-success/20 bg-success-surface p-4"
            >
              <CheckCircle2
                className="mt-0.5 size-5 shrink-0 text-success"
                aria-hidden
              />
              <div>
                <h3 className="text-body-medium text-foreground">
                  Payment sent for review
                </h3>
                <p className="mt-1 text-caption leading-5 text-muted-foreground">
                  Your payment details and screenshot were submitted. The
                  selected plan will only be activated if the administrator
                  approves the payment.
                </p>
                <Button
                  type="button"
                  className="mt-3"
                  variant="secondary"
                  onClick={() => onOpenChange(false)}
                >
                  Done
                </Button>
              </div>
            </section>
          ) : (
            <form
              onSubmit={form.handleSubmit(handleSubmit)}
              className="flex flex-col gap-4"
            >
              <section className="rounded-xl border border-primary/20 bg-primary-subtle p-4">
          <div className="flex items-start gap-2.5">
            <ClipboardList
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden
            />
            <div>
              <h3 className="text-body-medium text-foreground">
                Your account details for payment verification
              </h3>
              <p className="mt-1 text-caption leading-5 text-muted-foreground">
                Enter the account you paid from and attach the successful
                transfer screenshot. The administrator uses these details to
                verify your payment.
              </p>
            </div>
          </div>
        </section>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Your bank name"
                  autoComplete="organization"
                  error={form.formState.errors.bankName?.message}
                  {...form.register("bankName")}
                />
                <Input
                  label="Account holder name"
                  autoComplete="name"
                  error={form.formState.errors.accountHolderName?.message}
                  {...form.register("accountHolderName")}
                />
                <Input
                  label="Your account number"
                  autoComplete="off"
                  error={form.formState.errors.accountNumber?.message}
                  {...form.register("accountNumber")}
                />
                <Input
                  label="Your IBAN"
                  autoComplete="off"
                  error={form.formState.errors.iban?.message}
                  {...form.register("iban")}
                />
                <Input
                  label="Transaction reference (optional)"
                  autoComplete="off"
                  error={form.formState.errors.transactionReference?.message}
                  {...form.register("transactionReference")}
                />
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-caption-medium text-muted-foreground">
                  Payment screenshot
                </span>
                <input
                  {...form.register("screenshotDataUrl")}
                  type="hidden"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_SCREENSHOT_TYPES.join(",")}
                  className="sr-only"
                  onChange={(event) => {
                    void handleScreenshotChange(event)
                  }}
                  disabled={isReadingScreenshot || isSubmitting}
                />
                {screenshotDataUrl ? (
                  <div className="relative overflow-hidden rounded-xl border border-border bg-muted/35">
                    <img
                      src={screenshotDataUrl}
                      alt="Preview of payment screenshot"
                      className="max-h-64 w-full object-contain"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon-sm"
                      aria-label="Remove payment screenshot"
                      className="absolute top-2 right-2"
                      disabled={isSubmitting}
                      onClick={() => {
                        form.setValue("screenshotDataUrl", "", {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }}
                    >
                      <X aria-hidden />
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-muted/20 px-4 py-5 text-caption text-muted-foreground transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isReadingScreenshot || isSubmitting}
                  >
                    <ImagePlus className="size-5 text-primary" aria-hidden />
                    <span>
                      {isReadingScreenshot
                        ? "Reading screenshot..."
                        : "Choose payment screenshot"}
                    </span>
                    <span className="text-subtle-foreground">
                      PNG, JPG or WebP · up to 2.5 MB
                    </span>
                  </button>
                )}
                {form.formState.errors.screenshotDataUrl?.message ? (
                  <p role="alert" className="text-caption text-danger">
                    {form.formState.errors.screenshotDataUrl.message}
                  </p>
                ) : null}
                {!screenshotDataUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    disabled={isReadingScreenshot || isSubmitting}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Browse files
                  </Button>
                ) : null}
              </div>

              <p className="text-caption leading-5 text-muted-foreground">
                {currentPlanActive
                  ? "Your current plan remains active while this request is pending. The selected plan will replace it only after administrator approval."
                  : "This request will not activate a plan until the administrator approves your payment."}
              </p>

              <Button
                type="submit"
                className="w-full"
                loading={isSubmitting}
                disabled={isReadingScreenshot}
              >
                Submit payment for review
              </Button>
            </form>
          )
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

/**
 * Shows a static QR image for the selected mobile wallet. If the image has not
 * been added to `public/payment` yet, a friendly fallback keeps the dialog
 * usable instead of rendering a broken image.
 */
function PaymentQrCodePanel({ method }: { method: PaymentQrMethod }) {
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    setImageFailed(false)
  }, [method.imageSrc])

  if (imageFailed) {
    return (
      <div className="flex min-h-52 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-muted/20 px-6 py-8 text-center">
        <QrCode className="size-6 text-muted-foreground" aria-hidden />
        <p className="text-caption-medium text-foreground">
          {method.label} QR code is not available yet
        </p>
        <p className="max-w-xs text-caption leading-5 text-muted-foreground">
          Use the bank account details below, or contact the administrator to
          get the QR code.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="rounded-xl border border-border bg-white p-3">
        <img
          src={method.imageSrc}
          alt={`${method.label} QR code for the platform payment account`}
          className="size-48 object-contain sm:size-52"
          onError={() => setImageFailed(true)}
        />
      </div>
      <p className="text-center text-caption leading-5 text-muted-foreground">
        {method.helper}
      </p>
    </div>
  )
}
