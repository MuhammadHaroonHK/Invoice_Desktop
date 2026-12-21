import { cn } from "@/lib/utils"
import { formatCurrency } from "@/lib/format/currency"
import { formatActivityDate } from "@/lib/format/date"

import type { InvoiceDetail } from "../model/invoice-history"

interface InvoiceActivityProps {
  invoice: InvoiceDetail
}

function actorName(value: string | null) {
  const name = value?.trim()

  return name && name !== "Unknown user" ? name : "the billing team"
}

/**
 * Audit-style activity derived from immutable invoice events and append-only
 * payment records. No separate log is needed: every entry carries its own
 * timestamp and the user that performed the action.
 */
export function InvoiceActivity({ invoice }: InvoiceActivityProps) {
  const events = [
    {
      id: "issued",
      title: `Invoice issued by ${actorName(invoice.createdByName)}`,
      at: invoice.date,
      dot: "bg-primary",
      meta: null as string | null,
    },
    ...invoice.payments.map((payment) => ({
      id: `payment-${payment.id}`,
      title: `Payment of ${formatCurrency(payment.amount)} recorded`,
      at: payment.paidAt,
      dot: "bg-success",
      meta:
        payment.recordedByName && payment.recordedByName !== "Unknown user"
          ? `by ${payment.recordedByName}`
          : null,
    })),
    ...(invoice.cancelledAt
      ? [
          {
            id: "cancelled",
            title: `Invoice cancelled${
              invoice.cancelledByName
                ? ` by ${actorName(invoice.cancelledByName)}`
                : ""
            }`,
            at: invoice.cancelledAt,
            dot: "bg-neutral",
            meta: null as string | null,
          },
        ]
      : []),
  ].sort((left, right) => left.at.getTime() - right.at.getTime())

  return (
    <section
      aria-labelledby="invoice-activity-title"
      className="flex flex-col gap-3.5 surface-card p-5 px-6"
    >
      <h2 id="invoice-activity-title" className="text-h3 text-foreground">
        Activity
      </h2>

      <ol className="flex flex-col gap-3.5">
        {events.map((event) => (
          <li key={event.id} className="flex gap-3">
            <span className="flex w-2 shrink-0 justify-center pt-1.5">
              <span
                className={cn("size-2 shrink-0 rounded-full", event.dot)}
                aria-hidden
              />
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="text-body break-words text-foreground">
                {event.title}
              </p>
              <p className="text-caption break-words text-subtle-foreground">
                {formatActivityDate(event.at)}
                {event.meta ? ` · ${event.meta}` : ""}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
