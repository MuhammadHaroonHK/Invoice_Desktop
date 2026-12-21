import { mkdir } from "node:fs/promises"
import path from "node:path"

import { MongoMemoryServer } from "mongodb-memory-server"

/**
 * Optional local database for machines without MongoDB installed.
 *
 * This runs a real `mongod` process (downloaded by mongodb-memory-server) on
 * 127.0.0.1:27017 with a persistent data directory, so MONGODB_URI in .env
 * works unchanged. For a normal setup, install MongoDB Community/Atlas and
 * skip this process entirely.
 *
 * Usage: npm run dev:db
 */
async function main() {
  const port = Number(process.env.DEV_DB_PORT ?? 27017)
  const dbPath = path.resolve(process.cwd(), ".data", "mongodb")

  await mkdir(dbPath, { recursive: true })

  const mongod = await MongoMemoryServer.create({
    binary: { version: "8.2.6" },
    instance: {
      port,
      dbName: "printfix",
      dbPath,
    },
  })

  console.log(`[dev-db] MongoDB listening at ${mongod.getUri("printfix")}`)
  console.log(`[dev-db] data directory: ${dbPath}`)
  console.log("[dev-db] press Ctrl+C to stop")

  const keepAlive = setInterval(() => undefined, 60_000)

  let stopping = false

  async function shutdown(signal: string) {
    if (stopping) return
    stopping = true

    console.log(`[dev-db] ${signal} received, stopping...`)
    clearInterval(keepAlive)

    try {
      await mongod.stop()
      process.exit(0)
    } catch (error) {
      console.error("[dev-db] failed to stop cleanly", error)
      process.exit(1)
    }
  }

  process.on("SIGINT", () => void shutdown("SIGINT"))
  process.on("SIGTERM", () => void shutdown("SIGTERM"))
}

main().catch((error) => {
  console.error("[dev-db] failed to start", error)
  process.exit(1)
})
