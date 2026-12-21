
import cookieParser from "cookie-parser"
import cors from "cors"
import express from "express"

import { env } from "./config/env.js"
import { connectDatabase } from "./db/mongoose.js"
import { errorHandler } from "./middlewares/error-handler.js"
import { notFoundHandler } from "./middlewares/not-found.js"
import { verifyOrigin } from "./middlewares/verify-origin.js"
import { apiRouter } from "./routes/index.js"

/**
 * Builds the Express application.
 */
export function createApp() {
  const app = express()

  app.disable("x-powered-by")
  app.set("trust proxy", env.trustProxy ? 1 : false)

  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    }),
  )

  app.use(express.json({ limit: "6mb" }))
  app.use(express.urlencoded({ extended: true }))
  app.use(cookieParser())
  app.use(verifyOrigin)

  // Connect to MongoDB before handling API requests.
  app.use(async (_req, _res, next) => {
    try {
      await connectDatabase()
      next()
    } catch (error) {
      next(error)
    }
  })

  app.use("/api", apiRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

// Vercel uses this default export as the Express application.
const app = createApp()

export default app
