import { createContext, useContext } from "react"

import type { AuthUser, LoginInput } from "../model/auth"

export interface AuthContextValue {
  user: AuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (input: LoginInput) => Promise<AuthUser>
  logout: () => Promise<void>
  /** Clear the local session after the server has already revoked it. */
  clearSession: () => void
  isLoggingIn: boolean
  isLoggingOut: boolean
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>")
  }

  return context
}
