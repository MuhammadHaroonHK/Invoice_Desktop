import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import {
  createServiceRequest,
  deleteServiceRequest,
  listServices,
  setServiceActiveRequest,
  updateServiceRequest,
} from "../api/services.api"
import type {
  ServiceFormValues,
  ServiceListParams,
  ServiceListResult,
} from "../model/service"

export const serviceKeys = {
  all: ["services"] as const,
  list: (params: ServiceListParams) =>
    [...serviceKeys.all, "list", params] as const,
  active: [...["services"], "active"] as const,
}

export function useServices(params: ServiceListParams) {
  return useQuery({
    queryKey: serviceKeys.list(params),
    queryFn: () => listServices(params),
    placeholderData: keepPreviousData,
  })
}

/**
 * Every active catalog entry, used by the New Invoice picker. One page of 100
 * is enough for the shop's catalog; pagination is only for the management
 * screen.
 */
export function useActiveServices() {
  return useQuery({
    queryKey: serviceKeys.active,
    queryFn: () =>
      listServices({
        group: "all",
        status: "active",
        page: 1,
        pageSize: 100,
      }),
    select: (data: ServiceListResult) => data.items,
  })
}

export function useCreateService() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: ServiceFormValues) => createServiceRequest(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: serviceKeys.all })
    },
  })
}

export function useUpdateService() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string
      values: ServiceFormValues
    }) => updateServiceRequest(id, values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: serviceKeys.all })
    },
  })
}

export function useDeleteService() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteServiceRequest(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: serviceKeys.all })
    },
  })
}

export function useSetServiceActive() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      setServiceActiveRequest(id, isActive),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: serviceKeys.all })
    },
  })
}
