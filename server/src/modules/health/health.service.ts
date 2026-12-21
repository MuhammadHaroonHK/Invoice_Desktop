import { env } from "../../config/env.js"
import { getDatabaseStatus } from "../../db/mongoose.js"

export function getHealthStatus() {
  const database = getDatabaseStatus()
  const isHealthy = database === "connected"

  return {
    status: isHealthy ? ("ok" as const) : ("degraded" as const),
    env: env.nodeEnv,
    database,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  }
}
