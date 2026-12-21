import { http } from "@/lib/http"

import type {
  ServiceFormValues,
  ServiceItem,
  ServiceListParams,
  ServiceListResult,
} from "../model/service"

export async function listServices(
  params: ServiceListParams,
): Promise<ServiceListResult> {
  return http.get<ServiceListResult>("/services", {
    query: {
      q: params.q?.trim() || undefined,
      group: params.group,
      status: params.status,
      page: params.page,
      pageSize: params.pageSize,
    },
  })
}

export async function createServiceRequest(
  values: ServiceFormValues,
): Promise<ServiceItem> {
  const payload = await http.post<{ service: ServiceItem }>("/services", values)

  return payload.service
}

export async function updateServiceRequest(
  id: string,
  values: ServiceFormValues,
): Promise<ServiceItem> {
  const payload = await http.patch<{ service: ServiceItem }>(
    `/services/${id}`,
    values,
  )

  return payload.service
}

export async function deleteServiceRequest(id: string): Promise<ServiceItem> {
  const payload = await http.delete<{ service: ServiceItem }>(
    `/services/${encodeURIComponent(id)}`,
  )

  return payload.service
}

export async function setServiceActiveRequest(
  id: string,
  isActive: boolean,
): Promise<ServiceItem> {
  const payload = await http.patch<{ service: ServiceItem }>(
    `/services/${id}`,
    { isActive },
  )

  return payload.service
}
