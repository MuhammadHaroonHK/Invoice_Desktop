import type { RequestHandler } from "express"

import { signupSchema } from "./signup.schemas.js"
import { createTrialShop } from "./signup.service.js"

export const signupHandler: RequestHandler = async (req, res) => {
  const input = signupSchema.parse(req.body)

  res.status(201).json(await createTrialShop(input))
}
