import { Printer } from "lucide-react"

import { StatusBadge } from "@/components/ui/status-badge"
import { formatCurrency } from "@/lib/format/currency"
import { formatDate } from "@/lib/format/date"
import { cn } from "@/lib/utils"

import type { InvoiceDetail } from "../model/invoice-history"

interface InvoiceDocumentProps {
  invoice: InvoiceDetail
}

function Overline({ children }: { children: string }) {
  return (
    <p className="text-overline text-subtle-foreground uppercase">{children}</p>
  )
}

/**
 * The printable invoice sheet. It mirrors the Figma document down to the
 * five-column items table and the 300px totals stack, while collapsing the
 * meta grid and line items to readable cards on phones.
 */
export function InvoiceDocument({ invoice }: InvoiceDocumentProps) {
  const shop = invoice.shop
  const discountLabel =
    invoice.discountMode === "percent"
      ? `Discount (${invoice.discountValue}%)`
      : "Discount"
  const discountApplied = invoice.discountAmount > 0

  return (
    <article
      aria-label={`Invoice ${invoice.number}`}
      className="invoice-print-area flex flex-col gap-5 surface-card p-5 sm:gap-7 sm:p-7 lg:p-[36px_40px] xl:min-h-[877px]"
    >
      <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-tile bg-primary text-primary-foreground">
            {shop.logoUrl ? (
              <img
                src={shop.logoUrl}
                alt=""
                className="size-full bg-white object-contain p-1"
                loading="lazy"
              />
            ) : (
              <Printer className="size-[22px]" aria-hidden />
            )}
          </span>

          <div className="min-w-0">
            <h1 className="text-h2 break-words text-foreground">{shop.name}</h1>
            {shop.address ? (
              <p className="text-caption break-words text-muted-foreground">
                {shop.address}
              </p>
            ) : null}
            {shop.phone ? (
              <p className="text-caption break-words text-muted-foreground">
                {shop.phone}
              </p>
            ) : null}
          </div>
        </div>

        <div className="shrink-0 space-y-1 sm:text-right">
          <p className="text-h1 text-primary">INVOICE</p>
          <p className="text-body-medium text-foreground">{invoice.number}</p>
          <p className="text-caption text-muted-foreground">
            Date: {formatDate(invoice.date)}
          </p>
        </div>
      </header>

      <div className="h-px w-full bg-border" aria-hidden />

      <section
        aria-label="Invoice parties and status"
        className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_140px] sm:gap-6"
      >
        <div className="min-w-0">
          <Overline>Bill to</Overline>
          <p className="mt-1 text-h3 break-words text-foreground">
            {invoice.customer}
          </p>
          <p className="mt-1 text-body break-words text-muted-foreground">
            {invoice.phone || "No phone number"}
          </p>
          <p className="mt-1 text-body break-words text-muted-foreground">
            {invoice.address || "No address recorded"}
          </p>
        </div>

        <div className="min-w-0">
          <Overline>Device / reference</Overline>
          <p className="mt-1 text-h3 break-words text-foreground">
            {invoice.jobReference || "—"}
          </p>
          <p className="mt-1 text-body text-muted-foreground">
            Issued {formatDate(invoice.date)}
          </p>
        </div>

        <div className="min-w-0">
          <Overline>Status</Overline>
          <div className="mt-2">
            <StatusBadge status={invoice.status} />
          </div>
        </div>
      </section>

      <section aria-label="Invoice items" className="min-w-0">
        <div className="overflow-hidden rounded-tile border border-border">
          <div className="hidden h-10 items-center gap-4 border-b border-border bg-muted px-5 text-caption-medium text-muted-foreground sm:grid sm:grid-cols-[24px_minmax(0,1fr)_50px_100px_100px]">
            <span>#</span>
            <span>Description</span>
            <span className="text-right">Qty</span>
            <span className="text-right">Unit price</span>
            <span className="text-right">Amount</span>
          </div>

          <div className="grid h-10 grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-muted px-4 text-caption-medium text-muted-foreground sm:hidden">
            <span>#</span>
            <span>Description</span>
            <span className="text-right">Amount</span>
          </div>

          {invoice.lines.map((line, index) => (
            <div
              key={`${line.name}-${index}`}
              className={cn(
                "grid items-center gap-3 px-4 py-3",
                "grid-cols-[24px_minmax(0,1fr)_auto]",
                "border-b border-border last:border-b-0",
                "sm:min-h-[58px] sm:grid-cols-[24px_minmax(0,1fr)_50px_100px_100px] sm:gap-4 sm:px-5 sm:py-2",
              )}
            >
              <span className="self-start pt-0.5 text-body text-subtle-foreground sm:self-center sm:pt-0">
                {index + 1}
              </span>

              <div className="min-w-0">
                <p className="text-body-medium break-words text-foreground">
                  {line.name}
                </p>
                {line.description || line.type ? (
                  <p className="mt-0.5 text-caption break-words text-muted-foreground">
                    {line.description || line.type}
                  </p>
                ) : null}
                <p className="mt-0.5 text-caption text-muted-foreground sm:hidden">
                  {line.qty} × {formatCurrency(line.unitPrice)}
                </p>
              </div>

              <span className="hidden text-right text-body text-foreground sm:block">
                {line.qty}
              </span>
              <span className="hidden text-right text-body text-foreground sm:block">
                {formatCurrency(line.unitPrice)}
              </span>
              <span className="self-start text-right text-body-medium whitespace-nowrap text-foreground sm:self-center">
                {formatCurrency(line.lineTotal)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <dl className="ml-auto flex w-full max-w-[300px] flex-col gap-2.5">
        <div className="flex h-5 items-center justify-between gap-2">
          <dt className="text-body text-muted-foreground">Subtotal</dt>
          <dd className="text-body-medium whitespace-nowrap text-foreground">
            {formatCurrency(invoice.subtotal)}
          </dd>
        </div>

        <div className="flex h-5 items-center justify-between gap-2">
          <dt className="text-body text-muted-foreground">{discountLabel}</dt>
          <dd
            className={cn(
              "text-body-medium whitespace-nowrap",
              discountApplied ? "text-success" : "text-subtle-foreground",
            )}
          >
            {discountApplied
              ? `− ${formatCurrency(invoice.discountAmount)}`
              : formatCurrency(0)}
          </dd>
        </div>

        <div className="h-px w-full bg-border" aria-hidden />

        <div className="flex h-[26px] items-center justify-between gap-2">
          <dt className="text-h3 text-foreground">Grand total</dt>
          <dd className="text-h2 whitespace-nowrap text-foreground">
            {formatCurrency(invoice.grandTotal)}
          </dd>
        </div>

        <div className="flex h-5 items-center justify-between gap-2">
          <dt className="text-body text-muted-foreground">Amount paid</dt>
          <dd className="text-body-medium whitespace-nowrap text-success">
            {formatCurrency(invoice.paidAmount)}
          </dd>
        </div>

        <div
          className={cn(
            "flex min-h-[42px] items-center justify-between gap-2 rounded-control px-3 py-2.5",
            invoice.balance === null
              ? "bg-muted text-muted-foreground"
              : invoice.balance > 0
                ? "bg-danger-surface text-danger"
                : "bg-success-surface text-success",
          )}
        >
          <dt className="text-h3">Balance due</dt>
          <dd className="text-h3 whitespace-nowrap">
            {invoice.balance === null
              ? "—"
              : formatCurrency(invoice.balance)}
          </dd>
        </div>
      </dl>

      <div className="h-px w-full bg-border" aria-hidden />

      <footer className="flex flex-col gap-2">
        {invoice.notes ? (
          <p className="text-caption break-words text-muted-foreground">
            <span className="font-medium text-foreground">Notes: </span>
            {invoice.notes}
          </p>
        ) : null}
        <p className="text-caption text-subtle-foreground">
          Prices and descriptions are as recorded when this invoice was issued.
        </p>
      </footer>
    </article>
  )
}
