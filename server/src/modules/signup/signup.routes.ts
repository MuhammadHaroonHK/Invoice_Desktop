import { Router } from "express"
import { rateLimit } from "express-rate-limit"

import { signupHandler } from "./signup.controller.js"

const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many sign-up attempts. Please try again later.",
    code: "TOO_MANY_REQUESTS",
  },
})

/** Public trial registration. No session is created until the client signs in. */
export const signupRouter: Router = Router()

signupRouter.post("/", signupLimiter, signupHandler)
