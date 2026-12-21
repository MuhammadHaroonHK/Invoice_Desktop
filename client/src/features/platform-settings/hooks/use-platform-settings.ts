import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { AuthUser } from "@/features/auth"
import type { AccountFormValues } from "@/lib/validation/account"

import {
  changePlatformPasswordRequest,
  fetchPlatformSettings,
  updatePlatformProfileRequest,
  updatePlatformSettingsRequest,
  type UpdatePlatformSettingsPayload,
} from "../api/platform-settings.api"

export const platformSettingsKeys = {
  all: ["platform-settings"] as const,
  detail: ["platform-settings", "detail"] as const,
}

export function usePlatformSettings() {
  return useQuery({
    queryKey: platformSettingsKeys.detail,
    queryFn: fetchPlatformSettings,
  })
}

export function useUpdatePlatformSettings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdatePlatformSettingsPayload) =>
      updatePlatformSettingsRequest(input),
    onSuccess: (platform) => {
      queryClient.setQueryData(platformSettingsKeys.detail, platform)
      void queryClient.invalidateQueries({ queryKey: ["branding"] })
      void queryClient.invalidateQueries({ queryKey: ["auth", "me"] })
    },
  })
}

export function useUpdatePlatformProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: AccountFormValues) =>
      updatePlatformProfileRequest(input),
    onSuccess: (user: AuthUser) => {
      queryClient.setQueryData(["auth", "me"], user)
      void queryClient.invalidateQueries({
        queryKey: platformSettingsKeys.all,
      })
    },
  })
}

export function useChangePlatformPassword() {
  return useMutation({
    mutationFn: changePlatformPasswordRequest,
  })
}
