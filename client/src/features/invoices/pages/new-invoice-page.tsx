import { ArrowLeft, ArrowRight, Store } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { invoiceDetailPath } from "@/config/routes"
import { useBranding } from "@/features/branding"
import { useCreateService } from "@/features/services"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { getFormErrorMessage } from "@/lib/http"
import { cn } from "@/lib/utils"

import { CustomerDetailsCard } from "../components/customer-details-card"
import { InvoiceSummaryCard } from "../components/invoice-summary-card"
import { LineItemsCard } from "../components/line-items-card"
import type { CreateInvoiceInput } from "../api/invoices.api"
import {
  toCatalogItem,
  toServiceFormValues,
  type NewCatalogItemDraft,
} from "../data/new-invoice-data"
import {
  useCreateInvoice,
  useNextInvoiceNumber,
} from "../hooks/use-create-invoice"
import { useInvoiceCatalog } from "../hooks/use-invoice-catalog"
import { useInvoiceBuilder } from "../hooks/use-invoice-builder"

/**
 * Figma node 4:378 — "05 – New Invoice".
 *
 * The builder owns the local draft, while the invoice number and catalog come
 * from the API. Totals shown here mirror the server rules for instant feedback;
 * the API recalculates every amount when the invoice is issued.
 */
export function NewInvoicePage() {
  const { branding, shop } = useBranding()
  useDocumentTitle(`New Invoice — ${branding.name}`)

  const navigate = useNavigate()
  const nextNumberQuery = useNextInvoiceNumber()
  const catalogQuery = useInvoiceCatalog()
  const createMutation = useCreateInvoice()
  const createServiceMutation = useCreateService()
  const [step, setStep] = useState<"services" | "details">("services")

  const {
    draft,
    totals,
    updateField,
    updateLine,
    removeLine,
    addCatalogItem,
    addCustomLine,
    setDiscountMode,
    saveDraft,
    resetDraft,
  } = useInvoiceBuilder()

  const catalogItems = useMemo(
    () => (catalogQuery.data ?? []).map(toCatalogItem),
    [catalogQuery.data],
  )

  const missingDescriptions = draft.lines.some(
    (line) => line.description.trim().length === 0,
  )
  const canContinue =
    draft.lines.length > 0 &&
    totals.validLineCount > 0 &&
    !totals.hasInvalidLines &&
    !missingDescriptions

  async function handleCreateCatalogItem(item: NewCatalogItemDraft) {
    const service = await createServiceMutation.mutateAsync(
      toServiceFormValues(item),
    )

    addCatalogItem(toCatalogItem(service))

    toast.success("Saved to Services & Items", {
      description: `“${service.name}” is now in your catalog and added to this invoice.`,
    })
  }

  useEffect(() => {
    if (nextNumberQuery.data) {
      updateField("invoiceNumber", nextNumberQuery.data)
    }
  }, [nextNumberQuery.data, updateField])

  function handleNext() {
    if (draft.lines.length === 0) {
      toast.error("Add at least one service or item first.")
      return
    }

    if (totals.hasInvalidLines) {
      toast.error("Fix the highlighted lines before continuing.")
      return
    }

    if (missingDescriptions) {
      toast.error("Give every line a description before continuing.")
      return
    }

    if (totals.validLineCount === 0) {
      toast.error("Add at least one valid line before continuing.")
      return
    }

    setStep("details")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function handleBack() {
    setStep("services")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleIssue() {
    if (draft.customerName.trim().length < 2) {
      toast.error("Enter the customer name before issuing the invoice.")
      return
    }

    if (draft.phoneNumber.trim().length < 3) {
      toast.error("Enter the customer's phone number before issuing.")
      return
    }

    if (totals.validLineCount === 0) {
      toast.error("Add at least one valid line before issuing the invoice.")
      return
    }

    if (totals.hasInvalidLines) {
      toast.error(
        `Fix ${totals.invalidLineNumbers.length === 1 ? "the invalid line" : "the invalid lines"} before issuing the invoice.`,
      )
      return
    }

    if (draft.lines.some((line) => line.description.trim().length === 0)) {
      toast.error("Every line needs a description.")
      return
    }

    if (draft.paymentAmount > totals.grandTotal) {
      toast.error("Payment received cannot be greater than the grand total.")
      return
    }

    if (draft.discountMode === "percent" && draft.discountValue > 100) {
      toast.error("Percentage discounts cannot be more than 100%.")
      return
    }

    try {
      const invoice = await createMutation.mutateAsync({
        customerName: draft.customerName.trim(),
        phoneNumber: draft.phoneNumber.trim(),
        address: draft.address.trim(),
        jobReference: draft.jobReference.trim(),
        issuedAt: new Date(`${draft.invoiceDate}T12:00:00`).toISOString(),
        lines: draft.lines.map((line) => ({
          ...(line.serviceId ? { serviceId: line.serviceId } : {}),
          name: line.description.trim(),
          description: line.detail.trim(),
          qty: line.qty,
          unitPrice: line.unitPrice,
        })),
        discountMode: draft.discountMode,
        discountValue: draft.discountValue,
        paymentAmount: draft.paymentAmount,
        paymentMethod:
          draft.paymentMethod as CreateInvoiceInput["paymentMethod"],
      })

      toast.success(`Invoice ${invoice.number} issued`, {
        description: `${draft.customerName.trim()} · ${draft.lines.length} ${
          draft.lines.length === 1 ? "line" : "lines"
        }`,
      })

      resetDraft()
      navigate(invoiceDetailPath(invoice.number))
    } catch (error) {
      toast.error(
        getFormErrorMessage(error, "Could not issue the invoice. Please try again."),
      )
    }
  }

  function handleSaveDraft() {
    saveDraft()
    toast.success("Draft saved on this device.")
  }

  function handlePreview() {
    toast.info("PDF is available after the invoice is issued.", {
      description:
        "Issue the invoice, then download its PDF from Invoice History.",
    })
  }

  const isDetailsStep = step === "details"

  return (
    <div
      className={cn(
        "flex flex-col gap-5 px-4 pt-6 pb-8 sm:px-6 lg:px-8 lg:pt-7",
        isDetailsStep &&
          "xl:grid xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start 3xl:grid-cols-[minmax(0,1fr)_360px]",
      )}
    >
      <div className="flex min-w-0 flex-col gap-5">
        <section
          aria-label="Issuing shop identity"
          className="flex flex-col gap-3 surface-card p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-tile bg-primary-subtle text-primary">
              {branding.logoUrl ? (
                <img
                  src={branding.logoUrl}
                  alt=""
                  className="size-full bg-white object-contain p-1"
                  loading="lazy"
                />
              ) : (
                <Store className="size-5" aria-hidden />
              )}
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-body-medium font-semibold text-foreground">
                  {branding.name}
                </h2>
                <span className="inline-flex items-center rounded-full bg-primary-subtle px-2 py-0.5 text-caption-medium text-primary">
                  Issuing shop
                </span>
              </div>
              <p className="mt-0.5 truncate text-caption text-muted-foreground">
                {[shop?.phone ?? branding.supportPhone, shop?.address ?? branding.address]
                  .filter(Boolean)
                  .join(" · ") || "Shop details are shown on this invoice and customer receipt"}
              </p>
            </div>
          </div>
        </section>

        {isDetailsStep ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={ArrowLeft}
              onClick={handleBack}
              className="-ml-2 self-start"
            >
              Back to services
            </Button>

            <CustomerDetailsCard draft={draft} onFieldChange={updateField} />
          </>
        ) : (
          <>
            <LineItemsCard
              lines={draft.lines}
              totals={totals}
              catalogItems={catalogItems}
              catalogLoading={catalogQuery.isPending}
              catalogError={catalogQuery.isError}
              onAddCatalogItem={addCatalogItem}
              onCreateCatalogItem={handleCreateCatalogItem}
              onAddCustomLine={addCustomLine}
              onLineChange={updateLine}
              onRemoveLine={removeLine}
            />

            {draft.lines.length > 0 ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-body-medium text-foreground">
                    {canContinue ? "Services added" : "Almost there"}
                  </p>
                  <p className="text-caption text-muted-foreground">
                    {canContinue
                      ? "Continue to add the customer and invoice details."
                      : missingDescriptions
                        ? "Give every line a description to continue."
                        : totals.hasInvalidLines
                          ? "Fix the highlighted lines to continue."
                          : "Add at least one valid line to continue."}
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={handleNext}
                  disabled={!canContinue}
                  rightIcon={ArrowRight}
                  className="w-full sm:w-auto"
                >
                  Next: Customer details
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>

      {isDetailsStep ? (
        <div className="min-w-0 xl:sticky xl:top-[88px]">
          <InvoiceSummaryCard
            draft={draft}
            totals={totals}
            isIssuing={createMutation.isPending}
            onDiscountModeChange={setDiscountMode}
            onDiscountValueChange={(value) =>
              updateField("discountValue", value)
            }
            onPaymentAmountChange={(value) =>
              updateField("paymentAmount", value)
            }
            onPaymentMethodChange={(value) =>
              updateField("paymentMethod", value)
            }
            onIssue={() => {
              void handleIssue()
            }}
            onSaveDraft={handleSaveDraft}
            onPreview={handlePreview}
          />
        </div>
      ) : null}
    </div>
  )
}
