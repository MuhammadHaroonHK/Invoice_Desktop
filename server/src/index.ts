import { createApp } from "./app.js"
import { env } from "./config/env.js"
import { connectDatabase, disconnectDatabase } from "./db/mongoose.js"

async function bootstrap() {
  await connectDatabase()

  const app = createApp()
  const server = app.listen(env.port, () => {
    console.log(
      `[server] listening on http://localhost:${env.port} (${env.nodeEnv})`,
    )
  })

  let shuttingDown = false

  function shutdown(signal: string) {
    if (shuttingDown) return
    shuttingDown = true

    console.log(`[server] ${signal} received, shutting down...`)

    const forceExit = setTimeout(() => {
      console.error("[server] graceful shutdown timed out")
      process.exit(1)
    }, 10_000)

    forceExit.unref()

    server.close((error) => {
      clearTimeout(forceExit)

      if (error) {
        console.error("[server] failed to close cleanly", error)
      }

      void disconnectDatabase().finally(() => {
        process.exit(error ? 1 : 0)
      })
    })
  }

  process.on("SIGINT", () => shutdown("SIGINT"))
  process.on("SIGTERM", () => shutdown("SIGTERM"))
}

bootstrap().catch((error) => {
  console.error("[server] failed to start", error)
  process.exit(1)
})
