import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  listPlanPaymentsRequest,
  reviewPlanPaymentRequest,
} from "@/lib/plan-payments-api"
import type { PlanPaymentStatusFilter } from "@/lib/plan-payment"

export const planPaymentKeys = {
  all: ["plan-payments"] as const,
  list: (
    status: PlanPaymentStatusFilter,
    page: number,
    pageSize: number,
    from?: string,
    to?: string,
  ) =>
    [
      ...planPaymentKeys.all,
      "list",
      status,
      page,
      pageSize,
      from ?? null,
      to ?? null,
    ] as const,
  screenshot: (id: string) =>
    [...planPaymentKeys.all, "screenshot", id] as const,
}

export function usePlanPayments(
  status: PlanPaymentStatusFilter,
  page: number,
  pageSize: number,
  range: { from?: string; to?: string } = {},
) {
  return useQuery({
    queryKey: planPaymentKeys.list(
      status,
      page,
      pageSize,
      range.from,
      range.to,
    ),
    queryFn: () =>
      listPlanPaymentsRequest({
        status,
        from: range.from,
        to: range.to,
        page,
        pageSize,
      }),
    placeholderData: keepPreviousData,
  })
}

export function useReviewPlanPayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      decision,
    }: {
      id: string
      decision: "approve" | "reject"
    }) => reviewPlanPaymentRequest(id, decision),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planPaymentKeys.all })
      void queryClient.invalidateQueries({ queryKey: ["shops"] })
    },
  })
}
