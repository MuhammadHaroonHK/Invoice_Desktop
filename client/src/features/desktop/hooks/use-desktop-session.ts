import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { isDesktopRuntime } from "@/lib/desktop"

import {
  fetchDesktopSession,
  setupShopRequest,
  startTrialRequest,
  type DesktopSession,
  type SetupShopInput,
} from "../api/desktop.api"

export const desktopKeys = {
  all: ["desktop"] as const,
  session: ["desktop", "session"] as const,
}

export function useDesktopSession() {
  return useQuery({
    queryKey: desktopKeys.session,
    queryFn: fetchDesktopSession,
    enabled: isDesktopRuntime(),
    retry: 1,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  })
}

export function useStartTrial() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: startTrialRequest,
    onSuccess: (session) => {
      queryClient.setQueryData(desktopKeys.session, session)
    },
  })
}

export function useSetupShop() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: SetupShopInput) => setupShopRequest(input),
    onSuccess: async (shop) => {
      await queryClient.refetchQueries({
        queryKey: ["auth", "me"],
        exact: true,
      })
      queryClient.setQueryData<DesktopSession>(
        desktopKeys.session,
        (current) => (current ? { ...current, shop } : current),
      )
      void queryClient.invalidateQueries({ queryKey: ["branding"] })
    },
  })
}
