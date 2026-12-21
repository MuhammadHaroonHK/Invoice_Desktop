import { existsSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import dotenv from "dotenv"
import { z } from "zod"

// Load .env from known locations regardless of process.cwd():
// 1. cwd/.env (e.g. running from root or server directory)
// 2. cwd/server/.env (e.g. running from workspace root)
// 3. relative to this file (../../.env in src or dist)
const moduleDir = dirname(fileURLToPath(import.meta.url))
const candidates = [
  resolve(process.cwd(), ".env"),
  resolve(process.cwd(), "server", ".env"),
  resolve(moduleDir, "../../.env"),
  resolve(moduleDir, "../../../.env"),
]

for (const candidate of candidates) {
  if (existsSync(candidate)) {
    dotenv.config({ path: candidate, override: false })
  }
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173,http://127.0.0.1:5173")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),

  MONGODB_URI: z
    .string()
    .min(1)
    .default("mongodb://127.0.0.1:27017/printfix"),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32)
    .default("printfix-dev-access-secret-change-before-production-0001"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32)
    .default("printfix-dev-refresh-secret-change-before-production-0001"),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),

  COOKIE_SECURE: z.enum(["true", "false"]).optional(),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
  COOKIE_DOMAIN: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),

  TRUST_PROXY: z.enum(["true", "false"]).default("false"),

  LOGIN_RATE_LIMIT_WINDOW_MINUTES: z.coerce
    .number()
    .int()
    .positive()
    .default(15),
  LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),

  CLOUDINARY_CLOUD_NAME: z.string().trim().optional(),
  CLOUDINARY_API_KEY: z.string().trim().optional(),
  CLOUDINARY_API_SECRET: z.string().trim().optional(),
  CLOUDINARY_FOLDER: z.string().trim().min(1).default("printfix"),

  // Public client URL used in outbound links.
  APP_PUBLIC_URL: z
    .url()
    .default("http://localhost:5173")
    .transform((value) => value.replace(/\/+$/, "")),

  // Transactional email. With no SMTP credentials the server logs messages
  // to the console.
  SMTP_HOST: z.string().trim().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z.enum(["true", "false"]).default("false"),
  SMTP_USER: z.string().trim().optional(),
  SMTP_PASS: z.string().trim().optional(),
  EMAIL_FROM: z.string().trim().optional(),
  SUPPORT_NOTIFY_EMAIL: z.string().trim().optional(),
})

const result = envSchema.safeParse(process.env)

if (!result.success) {
  console.error(
    "Invalid server environment variables:",
    z.treeifyError(result.error),
  )
  process.exit(1)
}

const data = result.data
const isProduction = data.NODE_ENV === "production"
const cookieSecure =
  data.COOKIE_SECURE === undefined
    ? isProduction
    : data.COOKIE_SECURE === "true"

if (isProduction) {
  const placeholderSecrets = [
    data.JWT_ACCESS_SECRET,
    data.JWT_REFRESH_SECRET,
  ].filter(
    (secret) =>
      secret.includes("change-before-production") || secret.startsWith("printfix-dev-"),
  )

  if (placeholderSecrets.length > 0) {
    console.error(
      "[env] Refusing to start in production with development JWT secrets. Set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET.",
    )
    process.exit(1)
  }
}

if (data.COOKIE_SAME_SITE === "none" && !cookieSecure) {
  console.error(
    "[env] COOKIE_SAME_SITE=none requires COOKIE_SECURE=true (browsers reject insecure SameSite=None cookies).",
  )
  process.exit(1)
}

export const env = {
  nodeEnv: data.NODE_ENV,
  isProduction,
  isTest: data.NODE_ENV === "test",
  port: data.PORT,
  corsOrigins: data.CORS_ORIGINS,
  trustProxy: data.TRUST_PROXY === "true",

  mongodbUri: data.MONGODB_URI,

  jwtAccessSecret: data.JWT_ACCESS_SECRET,
  jwtRefreshSecret: data.JWT_REFRESH_SECRET,
  accessTokenTtlSeconds: data.ACCESS_TOKEN_TTL_MINUTES * 60,
  refreshTokenTtlSeconds: data.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60,

  cookieSecure,
  cookieSameSite: data.COOKIE_SAME_SITE,
  cookieDomain: data.COOKIE_DOMAIN,

  loginRateLimitWindowMs:
    data.LOGIN_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
  loginRateLimitMax: data.LOGIN_RATE_LIMIT_MAX,

  cloudinary: {
    cloudName: data.CLOUDINARY_CLOUD_NAME,
    apiKey: data.CLOUDINARY_API_KEY,
    apiSecret: data.CLOUDINARY_API_SECRET,
    folder: data.CLOUDINARY_FOLDER,
  },

  appPublicUrl: data.APP_PUBLIC_URL,

  email: {
    smtpHost: data.SMTP_HOST,
    smtpPort: data.SMTP_PORT,
    smtpSecure: data.SMTP_SECURE === "true",
    smtpUser: data.SMTP_USER,
    smtpPass: data.SMTP_PASS,
    from: data.EMAIL_FROM || data.SMTP_USER || "",
    supportNotifyEmail: data.SUPPORT_NOTIFY_EMAIL,
  },
} as const
