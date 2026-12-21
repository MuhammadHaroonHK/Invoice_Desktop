import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { ReactNode } from "react"

import { fetchMe, loginRequest, logoutRequest } from "../api/auth.api"
import { AuthContext, type AuthContextValue } from "./auth-context"

const authKeys = {
  me: ["auth", "me"] as const,
}

interface AuthProviderProps {
  children: ReactNode
}

/**
 * Global session state backed by HttpOnly cookies.
 *
 * No tokens are stored in JavaScript. On boot we ask /auth/me; the HTTP client
 * transparently rotates the session via /auth/refresh when the access cookie
 * has expired. Login/logout update the same query cache.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient()

  const meQuery = useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    retry: false,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  })

  const loginMutation = useMutation({
    mutationFn: loginRequest,
    onSuccess: (user) => {
      // Drop any cached data that belonged to a previous account.
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== "auth",
      })
      queryClient.setQueryData(authKeys.me, user)
    },
  })

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      queryClient.setQueryData(authKeys.me, null)
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== "auth",
      })
    },
  })

  function clearSession() {
    queryClient.setQueryData(authKeys.me, null)
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== "auth",
    })
  }

  const value: AuthContextValue = {
    user: meQuery.data ?? null,
    isLoading: meQuery.isPending,
    isAuthenticated: Boolean(meQuery.data),
    login: (input) => loginMutation.mutateAsync(input),
    logout: () => logoutMutation.mutateAsync(),
    clearSession,
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
