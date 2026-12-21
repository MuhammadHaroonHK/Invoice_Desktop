import { z } from "zod"

export interface TrialSignupInput {
  shopName: string
  shopPhone: string
  shopAddress: string
  logoDataUrl: string | null
  name: string
  username: string
  email: string
  password: string
}

export const trialSignupResultSchema = z.object({
  shop: z.object({
    id: z.string(),
    name: z.string(),
    trialEndsAt: z.string(),
  }),
  user: z.object({
    id: z.string(),
    name: z.string(),
    username: z.string(),
    email: z.string(),
  }),
})

export type TrialSignupResult = z.infer<typeof trialSignupResultSchema>
