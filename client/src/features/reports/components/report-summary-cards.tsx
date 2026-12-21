import { formatCurrency } from "@/lib/format/currency"
import { cn } from "@/lib/utils"

import {
  formatDayRow,
  formatMonthShort,
  formatMonthWindow,
  type ReportDailyPoint,
  type ReportMonthPoint,
} from "../model/report"

const dailyGrid =
  "grid grid-cols-[minmax(0,1fr)_64px_100px_100px_100px] items-center gap-3 px-6"
const monthlyGrid =
  "grid grid-cols-[minmax(0,1fr)_56px_94px_94px_86px] items-center gap-3 px-6"

function Amount({
  value,
  tone = "default",
  strong = false,
  className,
}: {
  value: number
  tone?: "default" | "success" | "danger" | "muted"
  strong?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        "tabular-nums",
        strong ? "text-body-medium" : "text-body",
        tone === "success" && "text-success",
        tone === "danger" && "text-danger",
        tone === "muted" && "text-subtle-foreground",
        tone === "default" && "text-foreground",
        className,
      )}
    >
      {formatCurrency(value)}
    </span>
  )
}

function EmptyRow({ message }: { message: string }) {
  return (
    <p className="px-6 py-8 text-center text-body text-muted-foreground">
      {message}
    </p>
  )
}

interface DailySummaryCardProps {
  points: ReportDailyPoint[]
  emptyMessage?: string
}

/**
 * Figma "Daily summary": the last seven days of the selected month, with
 * invoiced, received and outstanding amounts per day.
 */
export function DailySummaryCard({
  points,
  emptyMessage = "No days match your search.",
}: DailySummaryCardProps) {
  return (
    <section
      aria-labelledby="report-daily-summary-title"
      className="overflow-hidden surface-card"
    >
      <div className="px-6 pt-[18px] pb-[14px]">
        <h2
          id="report-daily-summary-title"
          className="text-h3 text-foreground"
        >
          Daily summary
        </h2>
        <p className="text-caption text-muted-foreground">Last 7 days</p>
      </div>

      {points.length === 0 ? (
        <EmptyRow message={emptyMessage} />
      ) : (
        <>
          <div className="3xl:hidden">
            {points.map((point) => (
              <div
                key={point.date}
                className="border-t border-border px-4 py-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-body-medium text-foreground">
                    {formatDayRow(point.date)}
                  </p>
                  <p className="text-caption text-muted-foreground">
                    {point.invoiceCount}{" "}
                    {point.invoiceCount === 1 ? "invoice" : "invoices"}
                  </p>
                </div>

                <dl className="mt-1.5 grid grid-cols-3 gap-2">
                  <div className="min-w-0">
                    <dt className="text-caption text-muted-foreground">
                      Invoiced
                    </dt>
                    <dd>
                      <Amount
                        value={point.invoiced}
                        className="text-caption-medium"
                      />
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-caption text-muted-foreground">
                      Received
                    </dt>
                    <dd>
                      <Amount
                        value={point.received}
                        tone="success"
                        className="text-caption-medium"
                      />
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-caption text-muted-foreground">
                      Outstanding
                    </dt>
                    <dd>
                      <Amount
                        value={point.outstanding}
                        tone={point.outstanding > 0 ? "danger" : "muted"}
                        className="text-caption-medium"
                      />
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          <div
            role="table"
            aria-label="Daily summary"
            className="hidden 3xl:block"
          >
            <div
              role="row"
              className={cn(
                "h-10 bg-muted text-caption-medium text-muted-foreground",
                dailyGrid,
              )}
            >
              <span role="columnheader">Date</span>
              <span role="columnheader" className="text-right">
                Invoices
              </span>
              <span role="columnheader" className="text-right">
                Invoiced
              </span>
              <span role="columnheader" className="text-right">
                Received
              </span>
              <span role="columnheader" className="text-right">
                Outstanding
              </span>
            </div>

            {points.map((point) => (
              <div
                key={point.date}
                role="row"
                className={cn("h-[46px]", dailyGrid)}
              >
                <span
                  role="cell"
                  className="truncate text-body-medium text-foreground"
                >
                  {formatDayRow(point.date)}
                </span>
                <span
                  role="cell"
                  className="text-right text-body tabular-nums text-muted-foreground"
                >
                  {point.invoiceCount}
                </span>
                <span role="cell" className="text-right">
                  <Amount value={point.invoiced} />
                </span>
                <span role="cell" className="text-right">
                  <Amount value={point.received} tone="success" />
                </span>
                <span role="cell" className="text-right">
                  <Amount
                    value={point.outstanding}
                    tone={point.outstanding > 0 ? "danger" : "muted"}
                  />
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

interface MonthlySummaryCardProps {
  points: ReportMonthPoint[]
  /** The real current month, used for the "(to date)" suffix. */
  currentMonth: string
  emptyMessage?: string
}

/**
 * Figma "Monthly summary": five months ending with the selected month, plus a
 * highlighted total row.
 */
export function MonthlySummaryCard({
  points,
  currentMonth,
  emptyMessage = "No months match your search.",
}: MonthlySummaryCardProps) {
  const total = points.reduce(
    (sum, point) => ({
      invoiced: sum.invoiced + point.invoiced,
      received: sum.received + point.received,
      outstanding: sum.outstanding + point.outstanding,
      invoiceCount: sum.invoiceCount + point.invoiceCount,
    }),
    { invoiced: 0, received: 0, outstanding: 0, invoiceCount: 0 },
  )

  return (
    <section
      aria-labelledby="report-monthly-summary-title"
      className="overflow-hidden surface-card"
    >
      <div className="px-6 pt-[18px] pb-[14px]">
        <h2
          id="report-monthly-summary-title"
          className="text-h3 text-foreground"
        >
          Monthly summary
        </h2>
        <p className="text-caption text-muted-foreground">
          {formatMonthWindow(points)}
        </p>
      </div>

      {points.length === 0 ? (
        <EmptyRow message={emptyMessage} />
      ) : (
        <>
          <div className="3xl:hidden">
            {points.map((point) => (
              <div
                key={point.month}
                className="border-t border-border px-4 py-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-body-medium text-foreground">
                    {formatMonthShort(point.month)}
                    {point.month === currentMonth ? " (to date)" : ""}
                  </p>
                  <p className="text-caption text-muted-foreground">
                    {point.invoiceCount}{" "}
                    {point.invoiceCount === 1 ? "invoice" : "invoices"}
                  </p>
                </div>

                <dl className="mt-1.5 grid grid-cols-3 gap-2">
                  <div className="min-w-0">
                    <dt className="text-caption text-muted-foreground">
                      Invoiced
                    </dt>
                    <dd>
                      <Amount
                        value={point.invoiced}
                        className="text-caption-medium"
                      />
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-caption text-muted-foreground">
                      Received
                    </dt>
                    <dd>
                      <Amount
                        value={point.received}
                        tone="success"
                        className="text-caption-medium"
                      />
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-caption text-muted-foreground">
                      Outstanding
                    </dt>
                    <dd>
                      <Amount
                        value={point.outstanding}
                        tone={point.outstanding > 0 ? "danger" : "muted"}
                        className="text-caption-medium"
                      />
                    </dd>
                  </div>
                </dl>
              </div>
            ))}

            <div className="border-t border-border bg-muted px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-body-medium text-foreground">Total</p>
                <p className="text-caption text-muted-foreground">
                  {total.invoiceCount}{" "}
                  {total.invoiceCount === 1 ? "invoice" : "invoices"}
                </p>
              </div>
              <dl className="mt-1.5 grid grid-cols-3 gap-2">
                <div className="min-w-0">
                  <dt className="text-caption text-muted-foreground">
                    Invoiced
                  </dt>
                  <dd>
                    <Amount
                      value={total.invoiced}
                      strong
                      className="text-caption-medium"
                    />
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-caption text-muted-foreground">
                    Received
                  </dt>
                  <dd>
                    <Amount
                      value={total.received}
                      tone="success"
                      strong
                      className="text-caption-medium"
                    />
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-caption text-muted-foreground">
                    Outstanding
                  </dt>
                  <dd>
                    <Amount
                      value={total.outstanding}
                      tone={total.outstanding > 0 ? "danger" : "muted"}
                      strong
                      className="text-caption-medium"
                    />
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div
            role="table"
            aria-label="Monthly summary"
            className="hidden 3xl:block"
          >
            <div
              role="row"
              className={cn(
                "h-10 bg-muted text-caption-medium text-muted-foreground",
                monthlyGrid,
              )}
            >
              <span role="columnheader">Month</span>
              <span role="columnheader" className="text-right">
                Invoices
              </span>
              <span role="columnheader" className="text-right">
                Invoiced
              </span>
              <span role="columnheader" className="text-right">
                Received
              </span>
              <span role="columnheader" className="text-right">
                Outstanding
              </span>
            </div>

            {points.map((point) => (
              <div
                key={point.month}
                role="row"
                className={cn("h-[46px]", monthlyGrid)}
              >
                <span
                  role="cell"
                  className="truncate text-body-medium text-foreground"
                >
                  {formatMonthShort(point.month)}
                  {point.month === currentMonth ? " (to date)" : ""}
                </span>
                <span
                  role="cell"
                  className="text-right text-body tabular-nums text-muted-foreground"
                >
                  {point.invoiceCount}
                </span>
                <span role="cell" className="text-right">
                  <Amount value={point.invoiced} />
                </span>
                <span role="cell" className="text-right">
                  <Amount value={point.received} tone="success" />
                </span>
                <span role="cell" className="text-right">
                  <Amount
                    value={point.outstanding}
                    tone={point.outstanding > 0 ? "danger" : "muted"}
                  />
                </span>
              </div>
            ))}

            <div
              role="row"
              className={cn(
                "h-[46px] border-t border-border bg-muted",
                monthlyGrid,
              )}
            >
              <span
                role="cell"
                className="text-body-medium text-foreground"
              >
                Total
              </span>
              <span
                role="cell"
                className="text-right text-body-medium tabular-nums text-foreground"
              >
                {total.invoiceCount}
              </span>
              <span role="cell" className="text-right">
                <Amount value={total.invoiced} strong />
              </span>
              <span role="cell" className="text-right">
                <Amount value={total.received} tone="success" strong />
              </span>
              <span role="cell" className="text-right">
                <Amount
                  value={total.outstanding}
                  tone={total.outstanding > 0 ? "danger" : "muted"}
                  strong
                />
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
