import { z } from "zod"

import { env } from "../config/env.js"
import { connectDatabase, disconnectDatabase } from "../db/mongoose.js"
import { hashPassword } from "../lib/password.js"
import { UserModel } from "../modules/auth/user.model.js"

const seedSchema = z.object({
  SEED_ADMIN_USERNAME: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .default("admin"),
  SEED_ADMIN_EMAIL: z.email().default("admin@printfix.local"),
  SEED_ADMIN_PASSWORD: z.string().min(8).max(72).default("Admin@12345"),
  SEED_ADMIN_NAME: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .default("Ali Shah"),
})

async function main() {
  if (env.isProduction && !process.env.SEED_ADMIN_PASSWORD) {
    console.error(
      "[seed] SEED_ADMIN_PASSWORD is required when NODE_ENV=production.",
    )
    process.exitCode = 1
    return
  }

  const parsed = seedSchema.safeParse(process.env)

  if (!parsed.success) {
    console.error("[seed] Invalid seed variables:", z.treeifyError(parsed.error))
    process.exitCode = 1
    return
  }

  const username = parsed.data.SEED_ADMIN_USERNAME.toLowerCase()
  const email = parsed.data.SEED_ADMIN_EMAIL.toLowerCase()

  await connectDatabase()

  const existing = await UserModel.findOne({
    $or: [{ username }, { email }],
  })

  if (existing) {
    console.log(
      `[seed] User already exists (${existing.username} / ${existing.email}); password left unchanged.`,
    )
    return
  }

  const passwordHash = await hashPassword(parsed.data.SEED_ADMIN_PASSWORD)

  const user = await UserModel.create({
    username,
    email,
    name: parsed.data.SEED_ADMIN_NAME,
    passwordHash,
    role: "admin",
    isActive: true,
  })

  console.log("[seed] Admin user created:")
  console.log(`  username: ${user.username}`)
  console.log(`  email:    ${user.email}`)
  console.log(`  role:     ${user.role}`)

  if (!env.isProduction) {
    console.log(`  password: ${parsed.data.SEED_ADMIN_PASSWORD}`)
  }
}

main()
  .catch((error) => {
    console.error("[seed] failed", error)
    process.exitCode = 1
  })
  .finally(async () => {
    await disconnectDatabase()
  })
