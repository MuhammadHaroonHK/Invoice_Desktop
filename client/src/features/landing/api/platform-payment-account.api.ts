import { http } from "@/lib/http"

import {
  platformPaymentAccountSchema,
  type PlatformPaymentAccount,
} from "@/lib/platform-payment-account"

export async function fetchPlatformPaymentAccount(): Promise<PlatformPaymentAccount> {
  const payload = await http.get<{ paymentAccount: unknown }>(
    "/platform/payment-account",
  )

  return platformPaymentAccountSchema.parse(payload.paymentAccount)
}
