import {
  Banknote,
  CreditCard,
  Landmark,
  Smartphone,
  type LucideIcon,
} from "lucide-react"

import { formatCurrency } from "@/lib/format/currency"
import { formatDateTime } from "@/lib/format/date"

import {
  getPaymentMethodLabel,
  type InvoiceDetail,
  type PaymentMethod,
} from "../model/invoice-history"

const methodIcons: Record<PaymentMethod, LucideIcon> = {
  cash: Banknote,
  card: CreditCard,
  "bank-transfer": Landmark,
  easypaisa: Smartphone,
  jazzcash: Smartphone,
}

interface InvoicePaymentHistoryProps {
  invoice: InvoiceDetail
}

/**
 * Payment ledger for the invoice. Each row keeps the amount, method, exact
 * timestamp and the operator's reference/note; entries are append-only.
 */
export function InvoicePaymentHistory({
  invoice,
}: InvoicePaymentHistoryProps) {
  const paymentCount = invoice.payments.length

  return (
    <section
      aria-labelledby="payment-history-title"
      className="flex flex-col gap-1 surface-card p-5 px-6 xl:min-h-[241px]"
    >
      <div className="flex items-center justify-between gap-3 pb-2">
        <h2 id="payment-history-title" className="text-h3 text-foreground">
          Payment history
        </h2>
        <span className="text-caption whitespace-nowrap text-muted-foreground">
          {paymentCount === 0
            ? "No payments"
            : `${paymentCount} ${paymentCount === 1 ? "payment" : "payments"}`}
        </span>
      </div>

      {paymentCount === 0 ? (
        <p className="py-3 text-body text-muted-foreground">
          No payments recorded yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {invoice.payments.map((payment) => {
            const Icon = methodIcons[payment.method]

            return (
              <li key={payment.id} className="flex gap-3 py-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-surface text-success">
                  <Icon className="size-[18px]" aria-hidden />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-body-medium text-foreground">
                      {formatCurrency(payment.amount)}
                    </p>
                    <p className="text-caption-medium text-muted-foreground">
                      {getPaymentMethodLabel(payment.method)}
                    </p>
                  </div>

                  <p className="text-caption text-muted-foreground">
                    {formatDateTime(payment.paidAt)}
                  </p>

                  {payment.note ? (
                    <p className="line-clamp-2 text-caption text-subtle-foreground">
                      {payment.note}
                    </p>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
