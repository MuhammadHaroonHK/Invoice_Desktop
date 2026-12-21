import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { fetchPlanPaymentSummary } from "@/lib/plan-payments-api"

export interface PlanPaymentSummaryRange {
  from?: string
  to?: string
}

export const planPaymentSummaryKey = (range: PlanPaymentSummaryRange) =>
  ["plan-payments", "summary", range.from ?? null, range.to ?? null] as const

/**
 * Platform-wide plan-payment totals. Shared by the admin overview and the
 * payments screen so both read the same earnings definition.
 */
export function usePlanPaymentSummary(range: PlanPaymentSummaryRange = {}) {
  return useQuery({
    queryKey: planPaymentSummaryKey(range),
    queryFn: () => fetchPlanPaymentSummary(range),
    placeholderData: keepPreviousData,
  })
}
