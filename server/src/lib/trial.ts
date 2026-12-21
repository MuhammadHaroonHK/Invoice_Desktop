const DAY_MS = 24 * 60 * 60 * 1000

/** End timestamp for a trial that starts now and lasts the given whole days. */
export function addTrialDays(days: number, from: Date = new Date()) {
  return new Date(from.getTime() + days * DAY_MS)
}

/**
 * Trials are optional: shops created by the platform administrator have no end
 * date and keep full access, while self-serve shops expire after their trial.
 */
export function isTrialExpired(
  trialEndsAt: Date | string | null | undefined,
  now: number = Date.now(),
) {
  if (!trialEndsAt) return false

  const end =
    trialEndsAt instanceof Date ? trialEndsAt.getTime() : Date.parse(trialEndsAt)

  return Number.isFinite(end) && end <= now
}
