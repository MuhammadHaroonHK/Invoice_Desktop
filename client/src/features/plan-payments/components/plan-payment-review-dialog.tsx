import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Check, ExternalLink, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getErrorMessage } from "@/lib/http"

import { fetchPlanPaymentScreenshot } from "@/lib/plan-payments-api"
import { planPaymentKeys } from "../hooks/use-plan-payments"
import type { PlanPayment } from "@/lib/plan-payment"

interface PlanPaymentReviewDialogProps {
  payment: PlanPayment | null
  isReviewing: boolean
  onOpenChange: (open: boolean) => void
  onReview: (decision: "approve" | "reject") => void
}

export function PlanPaymentReviewDialog({
  payment,
  isReviewing,
  onOpenChange,
  onReview,
}: PlanPaymentReviewDialogProps) {
  const screenshotQuery = useQuery({
    queryKey: planPaymentKeys.screenshot(payment?.id ?? ""),
    queryFn: () => fetchPlanPaymentScreenshot(payment!.id),
    enabled: Boolean(payment),
    staleTime: 5 * 60_000,
  })
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!screenshotQuery.data) {
      setScreenshotUrl(null)
      return
    }

    const url = URL.createObjectURL(screenshotQuery.data)
    setScreenshotUrl(url)

    return () => URL.revokeObjectURL(url)
  }, [screenshotQuery.data])

  return (
    <Dialog
      open={Boolean(payment)}
      onOpenChange={(open) => {
        if (!open) onOpenChange(false)
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Review payment</DialogTitle>
          <DialogDescription>
            Check the transfer screenshot and the shop's submitted account
            details before deciding.
          </DialogDescription>
        </DialogHeader>

        {payment ? (
          <div className="flex flex-col gap-5">
            <section className="grid gap-3 rounded-xl border border-border bg-muted/35 p-4 sm:grid-cols-2">
              <div>
                <p className="text-caption text-muted-foreground">Shop</p>
                <p className="mt-1 text-body-medium text-foreground">
                  {payment.shopName}
                </p>
                <p className="mt-0.5 break-all text-caption text-muted-foreground">
                  {payment.submitterName} · {payment.submitterEmail}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-caption text-muted-foreground">
                  Requested plan
                </p>
                <p className="mt-1 text-body-medium text-foreground">
                  {payment.planName}
                </p>
                <p className="mt-0.5 text-caption text-muted-foreground">
                  {payment.currency}{" "}
                  {payment.amount.toLocaleString("en-PK", {
                    maximumFractionDigits: 0,
                  })}
                </p>
              </div>
            </section>

            <section>
              <h3 className="text-body-medium text-foreground">
                Payer account details
              </h3>
              <dl className="mt-2 grid gap-x-6 rounded-xl border border-border px-4 sm:grid-cols-2">
                <div className="border-b border-border py-3">
                  <dt className="text-caption text-muted-foreground">Bank</dt>
                  <dd className="mt-1 text-caption-medium text-foreground">
                    {payment.bankName}
                  </dd>
                </div>
                <div className="border-b border-border py-3">
                  <dt className="text-caption text-muted-foreground">
                    Account holder
                  </dt>
                  <dd className="mt-1 text-caption-medium text-foreground">
                    {payment.accountHolderName}
                  </dd>
                </div>
                {payment.accountNumber ? (
                  <div className="border-b border-border py-3">
                    <dt className="text-caption text-muted-foreground">
                      Account number
                    </dt>
                    <dd className="mt-1 break-all text-caption-medium text-foreground">
                      {payment.accountNumber}
                    </dd>
                  </div>
                ) : null}
                {payment.iban ? (
                  <div className="border-b border-border py-3">
                    <dt className="text-caption text-muted-foreground">
                      IBAN
                    </dt>
                    <dd className="mt-1 break-all text-caption-medium text-foreground">
                      {payment.iban}
                    </dd>
                  </div>
                ) : null}
                {payment.transactionReference ? (
                  <div className="py-3 sm:col-span-2">
                    <dt className="text-caption text-muted-foreground">
                      Transaction reference
                    </dt>
                    <dd className="mt-1 break-all text-caption-medium text-foreground">
                      {payment.transactionReference}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            <section>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-body-medium text-foreground">
                  Payment screenshot
                </h3>
                {screenshotUrl ? (
                  <a
                    href={screenshotUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-caption-medium text-primary hover:underline"
                  >
                    Open full size
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                ) : null}
              </div>
              {screenshotQuery.isPending ? (
                <div className="mt-2 flex min-h-40 items-center justify-center rounded-xl border border-border bg-muted/30 text-caption text-muted-foreground">
                  Loading secure screenshot...
                </div>
              ) : screenshotQuery.isError ? (
                <div
                  role="alert"
                  className="mt-2 rounded-xl border border-danger/20 bg-danger-surface p-4 text-caption text-danger"
                >
                  Could not load the payment screenshot:{" "}
                  {getErrorMessage(screenshotQuery.error)}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    onClick={() => {
                      void screenshotQuery.refetch()
                    }}
                  >
                    Try again
                  </Button>
                </div>
              ) : screenshotUrl ? (
                <img
                  src={screenshotUrl}
                  alt={`Payment screenshot submitted by ${payment.shopName}`}
                  className="mt-2 max-h-[55dvh] w-full rounded-xl border border-border bg-muted/30 object-contain"
                />
              ) : null}
            </section>
          </div>
        ) : null}

        <DialogFooter className="sm:justify-between">
          {payment?.status === "pending" ? (
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="danger"
                leftIcon={X}
                loading={isReviewing}
                onClick={() => onReview("reject")}
              >
                Reject
              </Button>
              <Button
                type="button"
                variant="primary"
                leftIcon={Check}
                loading={isReviewing}
                disabled={screenshotQuery.isPending || screenshotQuery.isError}
                onClick={() => onReview("approve")}
              >
                Approve and activate plan
              </Button>
            </div>
          ) : payment?.status === "processing" ? (
            <Button
              type="button"
              variant="primary"
              leftIcon={Check}
              loading={isReviewing}
              disabled={screenshotQuery.isPending || screenshotQuery.isError}
              onClick={() => onReview("approve")}
            >
              Continue plan activation
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
