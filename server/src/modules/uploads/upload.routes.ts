import { Router } from "express"

import {
  requireAuth,
  requireRole,
  requireTrialActive,
} from "../../middlewares/authenticate.js"

import { uploadImageHandler } from "./upload.controller.js"

export const uploadsRouter: Router = Router()

uploadsRouter.use(requireAuth, requireRole("admin"), requireTrialActive)

uploadsRouter.post("/image", uploadImageHandler)
