import { AlertCircle, Download } from "lucide-react"
import { useDeferredValue, useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { KpiCard } from "@/components/ui/kpi-card"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { useBranding } from "@/features/branding"
import { formatCurrency } from "@/lib/format/currency"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { getErrorMessage } from "@/lib/http"
import { cn } from "@/lib/utils"

import { MonthPicker } from "../components/month-picker"
import { ReportChart } from "../components/report-chart"
import {
  DailySummaryCard,
  MonthlySummaryCard,
} from "../components/report-summary-cards"
import { useReportSummary } from "../hooks/use-report-summary"
import {
  averageInvoiceValue,
  buildMonthRange,
  formatDayFull,
  formatDayRow,
  formatMonthLong,
  formatMonthShort,
  formatMonthWindow,
  isFutureMonth,
  isMonthKey,
  monthKeyOf,
  summarizeMonths,
  type ReportMonthPoint,
  type ReportPeriodTotals,
  type ReportSummary,
} from "../model/report"

type ReportView = "daily" | "monthly"

const pageClassName = "flex flex-col gap-5 px-4 pt-6 pb-8 sm:px-6 lg:px-8"

const kpiGrid =
  "grid grid-cols-1 gap-5 sm:grid-cols-2 3xl:grid-cols-4"

function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

function ReportsSkeleton() {
  return (
    <div className={pageClassName} role="status" aria-label="Loading reports">
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-10 w-[164px] rounded-[10px]" />
        <Skeleton className="h-10 w-[168px] rounded-control" />
        <Skeleton className="ml-auto h-10 w-[111px] rounded-control" />
      </div>

      <section className={kpiGrid}>
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex h-[126px] flex-col gap-2 surface-card p-5"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-4 w-36" />
          </div>
        ))}
      </section>

      <Skeleton className="h-[330px] w-full rounded-card" />

      <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
        <Skeleton className="h-[436px] w-full rounded-card" />
        <Skeleton className="h-[390px] w-full rounded-card" />
      </div>
    </div>
  )
}

function periodTotals(report: ReportSummary, view: ReportView): ReportPeriodTotals {
  if (view === "monthly") return summarizeMonths(report.monthly)

  return {
    invoiced: report.totals.invoiced,
    paymentsReceived: report.totals.paymentsReceived,
    outstanding: report.totals.outstanding,
    invoiceCount: report.totals.invoiceCount,
    paymentCount: report.totals.paymentCount,
  }
}

function exportCsv(
  view: ReportView,
  month: string,
  range: { from: string; to: string },
  daily: ReportSummary["daily"],
  monthly: ReportMonthPoint[],
  brandName: string,
) {
  const header =
    view === "daily"
      ? ["Date", "Invoices", "Invoiced", "Received", "Outstanding"]
      : ["Month", "Invoices", "Invoiced", "Received", "Outstanding"]

  const rows =
    view === "daily"
      ? daily.map((point) => [
          formatDayRow(point.date),
          String(point.invoiceCount),
          String(point.invoiced),
          String(point.received),
          String(point.outstanding),
        ])
      : monthly.map((point) => [
          formatMonthShort(point.month),
          String(point.invoiceCount),
          String(point.invoiced),
          String(point.received),
          String(point.outstanding),
        ])

  const title =
    view === "daily"
      ? `Daily totals — ${formatMonthLong(month)}`
      : `Monthly totals — ${formatMonthWindow(monthly)}`

  const escape = (value: string) => `"${value.replaceAll('"', '""')}"`
  const fileSlug =
    brandName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "printfix"
  const lines = [
    [escape(`${brandName} report`), escape(title)].join(","),
    [escape("Period"), escape(`${range.from} to ${range.to}`)].join(","),
    "",
    header.map(escape).join(","),
    ...rows.map((row) => row.map(escape).join(",")),
  ]

  const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], {
    type: "text/csv;charset=utf-8;",
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${fileSlug}-report-${month}-${view}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

/**
 * Figma node 09 — Reports.
 *
 * A Daily/Monthly segmented view over a month picker, four period KPIs, a
 * grouped bar chart and the last-7-days / last-5-months summary tables. Every
 * figure comes from `/api/reports/summary`; the chart columns are focusable
 * buttons so exact figures are available without a mouse.
 */
export function ReportsPage() {
  const { branding } = useBranding()
  useDocumentTitle(`Reports — ${branding.name}`)

  const [searchParams, setSearchParams] = useSearchParams()
  const search = useDeferredValue(searchParams.get("q") ?? "")
  const term = search.trim().toLowerCase()

  const view: ReportView =
    searchParams.get("view") === "monthly" ? "monthly" : "daily"

  const todayMonth = monthKeyOf()
  const monthParam = searchParams.get("month")
  const selectedMonth =
    monthParam && isMonthKey(monthParam) && !isFutureMonth(monthParam)
      ? monthParam
      : todayMonth

  const range = useMemo(
    () => buildMonthRange(selectedMonth),
    [selectedMonth],
  )
  const query = useReportSummary(range)

  function updateParams(next: { view?: ReportView; month?: string }) {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)

        if (next.view) {
          if (next.view === "daily") params.delete("view")
          else params.set("view", next.view)
        }

        if (next.month) params.set("month", next.month)

        return params
      },
      { replace: true },
    )
  }

  const report = query.data

  const dailyRows = useMemo(() => {
    if (!report) return []

    const rows = report.daily.slice(-7)
    if (!term) return rows

    return rows.filter((row) => formatDayRow(row.date).toLowerCase().includes(term))
  }, [report, term])

  const monthlyRows = useMemo(() => {
    if (!report) return []
    if (!term) return report.monthly

    return report.monthly.filter((row) =>
      formatMonthShort(row.month).toLowerCase().includes(term),
    )
  }, [report, term])

  if (query.isPending) {
    return <ReportsSkeleton />
  }

  if (query.isError && !query.data) {
    return (
      <div className={pageClassName}>
        <div className="flex flex-col items-center justify-center gap-3 surface-card px-6 py-20 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-danger-surface text-danger">
            <AlertCircle className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-h3 text-foreground">Could not load reports</p>
            <p className="mt-1 text-body text-muted-foreground">
              {getErrorMessage(query.error)}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              void query.refetch()
            }}
          >
            Try again
          </Button>
        </div>
      </div>
    )
  }

  if (!report) return null

  const totals = periodTotals(report, view)
  const isCurrentMonth = selectedMonth === todayMonth

  const chartPoints =
    view === "daily"
      ? report.daily.map((point) => ({
          key: point.date,
          label: String(Number(point.date.slice(8, 10))),
          fullLabel: formatDayFull(point.date),
          invoiced: point.invoiced,
          received: point.received,
          outstanding: point.outstanding,
          invoiceCount: point.invoiceCount,
          paymentCount: point.paymentCount,
          highlight: isCurrentMonth && point.date === range.to,
        }))
      : report.monthly.map((point) => ({
          key: point.month,
          label: formatMonthShort(point.month).split(" ")[0] ?? point.month,
          fullLabel: formatMonthLong(point.month),
          invoiced: point.invoiced,
          received: point.received,
          outstanding: point.outstanding,
          invoiceCount: point.invoiceCount,
          paymentCount: point.paymentCount,
          highlight: point.month === selectedMonth,
        }))

  const chartTitle =
    view === "daily"
      ? `Daily totals — ${formatMonthLong(selectedMonth)}`
      : `Monthly totals — ${formatMonthWindow(report.monthly)}`

  function handleExport(summary: ReportSummary) {
    exportCsv(
      view,
      selectedMonth,
      summary.range,
      summary.daily,
      summary.monthly,
      branding.name,
    )
    toast.success("Report exported", {
      description: `printfix-report-${selectedMonth}-${view}.csv`,
    })
  }

  return (
    <div className={pageClassName}>
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedTabs<ReportView>
          items={[
            { value: "daily", label: "Daily" },
            { value: "monthly", label: "Monthly" },
          ]}
          value={view}
          onChange={(next) => updateParams({ view: next })}
          ariaLabel="Report granularity"
        />

        <MonthPicker
          value={selectedMonth}
          onChange={(next) => updateParams({ month: next })}
          maxMonth={todayMonth}
        />

        <div className="ml-auto">
          <Button
            type="button"
            variant="secondary"
            className="w-[111px]"
            onClick={() => handleExport(report)}
            title="Download the current view as CSV"
          >
            <Download className="size-4 sm:hidden" aria-hidden />
            Export
          </Button>
        </div>
      </div>

      <div
        aria-busy={query.isFetching || undefined}
        className={cn(
          "flex flex-col gap-5 transition-opacity",
          query.isFetching && "opacity-60",
        )}
      >
        <section aria-label="Report totals" className={kpiGrid}>
          <KpiCard
            label="Total invoiced"
            value={formatCurrency(totals.invoiced)}
            note={plural(totals.invoiceCount, "invoice") + " issued"}
          />
          <KpiCard
            label="Payments received"
            value={formatCurrency(totals.paymentsReceived)}
            note={plural(totals.paymentCount, "payment") + " recorded"}
          />
          <KpiCard
            label="Outstanding balance"
            value={formatCurrency(totals.outstanding)}
            note="Across invoices with a balance"
          />
          <KpiCard
            label="Average invoice"
            value={formatCurrency(averageInvoiceValue(totals))}
            note="Average value per invoice issued"
          />
        </section>

        <ReportChart
          title={chartTitle}
          subtitle="Invoiced amount vs payments received"
          points={chartPoints}
          mode={view}
        />

        <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
          <DailySummaryCard points={dailyRows} />
          <MonthlySummaryCard
            points={monthlyRows}
            currentMonth={todayMonth}
          />
        </div>
      </div>
    </div>
  )
}
