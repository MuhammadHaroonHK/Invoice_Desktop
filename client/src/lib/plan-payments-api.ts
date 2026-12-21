import { z } from "zod"

import { http } from "@/lib/http"

import {
  planPaymentListSchema,
  planPaymentSchema,
  planPaymentSummarySchema,
  type PlanPaymentFormValues,
  type PlanPaymentKey,
  type PlanPaymentList,
  type PlanPaymentStatusFilter,
  type PlanPaymentSummary,
} from "./plan-payment"

export async function submitPlanPaymentRequest(
  planKey: PlanPaymentKey,
  values: PlanPaymentFormValues,
) {
  const payload = await http.post<{ payment: unknown }>(
    "/plan-payments",
    { planKey, ...values },
    { timeoutMs: 60_000 },
  )

  return planPaymentSchema.parse(payload.payment)
}

export async function listPlanPaymentsRequest(input: {
  status: PlanPaymentStatusFilter
  from?: string
  to?: string
  page: number
  pageSize: number
}): Promise<PlanPaymentList> {
  const payload = await http.get<unknown>("/plan-payments", {
    query: input,
  })

  return planPaymentListSchema.parse(payload)
}

export async function fetchPlanPaymentSummary(input?: {
  from?: string
  to?: string
}): Promise<PlanPaymentSummary> {
  const payload = await http.get<unknown>("/plan-payments/summary", {
    query: input,
  })

  return planPaymentSummarySchema.parse(payload)
}

export async function fetchPlanPaymentScreenshot(id: string): Promise<Blob> {
  const payload = await http.get<Blob>(
    `/plan-payments/${encodeURIComponent(id)}/screenshot`,
    { responseType: "blob", timeoutMs: 30_000 },
  )

  if (!(payload instanceof Blob)) {
    throw new Error("The payment screenshot could not be loaded.")
  }

  return payload
}

const reviewedPaymentSchema = z.object({
  payment: z.object({
    id: z.string(),
    status: z.enum(["approved", "rejected"]),
  }),
})

export async function reviewPlanPaymentRequest(
  id: string,
  decision: "approve" | "reject",
) {
  const payload = await http.patch<unknown>(
    `/plan-payments/${encodeURIComponent(id)}/review`,
    { decision },
  )

  return reviewedPaymentSchema.parse(payload).payment
}
