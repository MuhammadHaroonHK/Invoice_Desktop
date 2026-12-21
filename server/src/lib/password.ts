import { compare, hash } from "bcryptjs"

const SALT_ROUNDS = 12

/**
 * bcrypt hashes are capped at 72 bytes; validation enforces that limit at the
 * edges so two different long passwords can never collapse to the same hash.
 */
export function hashPassword(password: string) {
  return hash(password, SALT_ROUNDS)
}

export function verifyPassword(password: string, passwordHash: string) {
  return compare(password, passwordHash)
}

/**
 * A valid hash of a throwaway password. Unknown users are compared against it
 * so a failed login takes roughly the same time whether the account exists or
 * not (mitigates username enumeration through timing).
 */
export const DUMMY_PASSWORD_HASH =
  "$2b$12$27hCw/ZtgbEv/bZ09ANZ2elO2WA8AZxA3YrK6E9Yh2t51N18IUl1G"
