import { z } from "zod"

import { accountFormSchema } from "./account"

export const signupAccountFormSchema = accountFormSchema
  .extend({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password is too long."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })

export type SignupAccountFormValues = z.infer<typeof signupAccountFormSchema>
