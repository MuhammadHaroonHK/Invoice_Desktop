import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { fetchReportSummary } from "../api/reports.api"
import type { ReportRange } from "../model/report"

export const reportKeys = {
  all: ["reports"] as const,
  summary: (range: ReportRange) =>
    [...reportKeys.all, "summary", range] as const,
}

export function useReportSummary(range: ReportRange) {
  return useQuery({
    queryKey: reportKeys.summary(range),
    queryFn: () => fetchReportSummary(range),
    placeholderData: keepPreviousData,
  })
}
