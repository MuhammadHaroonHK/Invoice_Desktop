import { z } from "zod"

/**
 * Environment contract. Fails fast (in dev) if a value is malformed,
 * so misconfigured deployments never reach the UI silently.
 */
const apiBaseUrl = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) => value.startsWith("/") || /^https?:\/\//i.test(value),
    "VITE_API_BASE_URL must be a relative path (e.g. /api) or an absolute URL",
  )
  .default("/api")

const envSchema = z.object({
  VITE_API_BASE_URL: apiBaseUrl,
  VITE_ENABLE_MOCKS: z.enum(["true", "false"]).default("false"),
})

const parsed = envSchema.safeParse(import.meta.env)

if (!parsed.success) {
  console.error("Invalid environment variables:", z.treeifyError(parsed.error))
  throw new Error(
    "Invalid environment variables. Check your .env file against .env.example.",
  )
}

export const env = {
  apiBaseUrl: parsed.data.VITE_API_BASE_URL.replace(/\/+$/, "") || "/api",
  enableMocks: parsed.data.VITE_ENABLE_MOCKS === "true",
  isDev: import.meta.env.DEV,
} as const
