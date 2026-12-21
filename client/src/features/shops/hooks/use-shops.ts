import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import {
  createShopRequest,
  deleteShopRequest,
  fetchShopOverview,
  listShops,
  setShopActiveRequest,
  setShopPlanRequest,
  updateShopRequest,
} from "../api/shops.api"
import type {
  ShopFormValues,
  ShopListParams,
} from "../model/shop"

export const shopKeys = {
  all: ["shops"] as const,
  list: (params: ShopListParams) =>
    [...shopKeys.all, "list", params] as const,
  overview: [...["shops"], "overview"] as const,
}

export function useShops(params: ShopListParams) {
  return useQuery({
    queryKey: shopKeys.list(params),
    queryFn: () => listShops(params),
    placeholderData: keepPreviousData,
  })
}

export function useShopOverview() {
  return useQuery({
    queryKey: shopKeys.overview,
    queryFn: fetchShopOverview,
  })
}

export function useCreateShop() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: ShopFormValues) => createShopRequest(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shopKeys.all })
    },
  })
}

export function useUpdateShop() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string
      values: ShopFormValues
    }) => updateShopRequest(id, values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shopKeys.all })
    },
  })
}

export function useSetShopActive() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      setShopActiveRequest(id, isActive),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shopKeys.all })
    },
  })
}

export function useSetShopPlan() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, plan }: { id: string; plan: string }) =>
      setShopPlanRequest(id, plan),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shopKeys.all })
    },
  })
}

export function useDeleteShop() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteShopRequest(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shopKeys.all })
    },
  })
}
