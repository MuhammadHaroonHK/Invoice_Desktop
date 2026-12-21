import { http } from "@/lib/http"

import {
  trialSignupResultSchema,
  type TrialSignupInput,
  type TrialSignupResult,
} from "../model/trial-signup"

export async function createTrialShop(
  input: TrialSignupInput,
): Promise<TrialSignupResult> {
  const payload = await http.post<unknown>("/signup", input, {
    skipAuth: true,
    retryAuth: false,
  })

  return trialSignupResultSchema.parse(payload)
}
