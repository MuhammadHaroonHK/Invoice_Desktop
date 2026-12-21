import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { AuthUser } from "@/features/auth"
import type { AccountFormValues } from "@/lib/validation/account"

import {
  changePasswordRequest,
  fetchShopSettings,
  updateProfileRequest,
  updateShopSettingsRequest,
  type UpdateShopSettingsPayload,
} from "../api/shop-settings.api"

export const shopSettingsKeys = {
  all: ["shop-settings"] as const,
  detail: ["shop-settings", "detail"] as const,
}

export function useShopSettings() {
  return useQuery({
    queryKey: shopSettingsKeys.detail,
    queryFn: fetchShopSettings,
  })
}

export function useUpdateShopSettings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateShopSettingsPayload) =>
      updateShopSettingsRequest(input),
    onSuccess: (shop) => {
      queryClient.setQueryData(shopSettingsKeys.detail, shop)
      void queryClient.invalidateQueries({ queryKey: ["branding"] })
      void queryClient.invalidateQueries({ queryKey: ["auth", "me"] })
      void queryClient.invalidateQueries({ queryKey: ["invoices"] })
    },
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: AccountFormValues) => updateProfileRequest(input),
    onSuccess: (user: AuthUser) => {
      queryClient.setQueryData(["auth", "me"], user)
      void queryClient.invalidateQueries({ queryKey: shopSettingsKeys.all })
    },
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: changePasswordRequest,
  })
}
