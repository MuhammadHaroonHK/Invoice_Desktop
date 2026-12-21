import { z } from "zod"

export const platformPaymentAccountSchema = z.object({
  bankName: z.string(),
  accountHolderName: z.string(),
  accountNumber: z.string(),
  iban: z.string(),
  branchName: z.string(),
  branchCode: z.string(),
})

export type PlatformPaymentAccount = z.infer<
  typeof platformPaymentAccountSchema
>
