import { Router } from "express"
import { rateLimit } from "express-rate-limit"

import { env } from "../../config/env.js"
import { requireAuth } from "../../middlewares/authenticate.js"

import {
  changePasswordHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
  updateProfileHandler,
} from "./auth.controller.js"

const loginLimiter = rateLimit({
  windowMs: env.loginRateLimitWindowMs,
  limit: env.loginRateLimitMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  // Successful sign-ins should not count toward the brute-force budget.
  skipSuccessfulRequests: true,
  message: {
    message: "Too many sign-in attempts. Please try again later.",
    code: "TOO_MANY_REQUESTS",
  },
})

const refreshLimiter = rateLimit({
  windowMs: env.loginRateLimitWindowMs,
  limit: env.loginRateLimitMax * 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many session refresh attempts. Please sign in again.",
    code: "TOO_MANY_REQUESTS",
  },
})

export const authRouter: Router = Router()

authRouter.post("/login", loginLimiter, loginHandler)
authRouter.post("/refresh", refreshLimiter, refreshHandler)
authRouter.post("/logout", logoutHandler)
authRouter.get("/me", requireAuth, meHandler)
authRouter.patch("/profile", requireAuth, updateProfileHandler)
authRouter.patch("/password", loginLimiter, requireAuth, changePasswordHandler)
