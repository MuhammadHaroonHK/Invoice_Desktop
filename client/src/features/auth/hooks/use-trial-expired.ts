import { useEffect, useState } from "react"

import { isTrialExpired, type AuthUser } from "../model/auth"

/**
 * Keeps the trial gate in sync when a session stays open across the exact
 * expiry moment. Server checks still enforce access on every API request.
 */
export function useTrialExpired(user: AuthUser | null | undefined) {
  const [expired, setExpired] = useState(() => isTrialExpired(user))

  useEffect(() => {
    const next = isTrialExpired(user)
    setExpired(next)

    if (next || !user?.trialEndsAt) return

    const remaining = Date.parse(user.trialEndsAt) - Date.now()
    const timeout = window.setTimeout(
      () => setExpired(true),
      Math.min(Math.max(remaining, 0) + 1000, 2_147_483_647),
    )

    return () => window.clearTimeout(timeout)
  }, [user])

  return expired
}
