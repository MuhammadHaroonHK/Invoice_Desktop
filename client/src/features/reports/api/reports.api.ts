import { http } from "@/lib/http"

import type { ReportRange, ReportSummary } from "../model/report"

export async function fetchReportSummary(
  range: ReportRange,
): Promise<ReportSummary> {
  return http.get<ReportSummary>("/reports/summary", {
    query: { from: range.from, to: range.to },
  })
}
