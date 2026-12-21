import mongoose from "mongoose"

import { env } from "../config/env.js"

const READY_STATES: Record<number, string> = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
}

let connectionPromise: Promise<typeof mongoose> | null = null

export async function connectDatabase(uri: string = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) return

  if (!connectionPromise || mongoose.connection.readyState === 0) {
    mongoose.set("strictQuery", true)

    connectionPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10_000,
        maxPoolSize: 10,
      })
      .then((connected) => {
        const { host, name } = mongoose.connection
        console.log(`[db] connected to ${host}/${name}`)
        return connected
      })
      .catch((error) => {
        connectionPromise = null
        throw error
      })
  }

  await connectionPromise
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

export function getDatabaseStatus() {
  return READY_STATES[mongoose.connection.readyState] ?? "unknown"
}
