import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ApiError } from "@/lib/http"
import { cn } from "@/lib/utils"

import { useAuth } from "../hooks/auth-context"
import { loginSchema, type LoginInput } from "../model/auth"
import { ForgotPasswordDialog } from "./forgot-password-dialog"

interface LoginFormProps {
  className?: string
}

function getLoginErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Invalid username or password."
    return error.message
  }

  return "Unable to sign in. Please try again."
}

export function LoginForm({ className }: LoginFormProps) {
  const { login } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  })

  const onSubmit = handleSubmit(
    async (values) => {
      setFormError(null)

      try {
        await login(values)
      } catch (error) {
        setFormError(getLoginErrorMessage(error))
      }
    },
    () => setFormError(null),
  )

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className={cn("flex flex-col gap-5", className)}
    >
      <Input
        label="Username"
        autoComplete="username"
        placeholder="Enter your username"
        disabled={isSubmitting}
        error={errors.identifier?.message}
        {...register("identifier")}
      />

      <Input
        label="Password"
        type="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        disabled={isSubmitting}
        error={errors.password?.message}
        {...register("password")}
      />

      <div className="flex justify-end">
        <ForgotPasswordDialog />
      </div>

      {formError ? (
        <p
          role="alert"
          className="rounded-control bg-danger-surface px-3 py-2.5 text-caption text-danger"
        >
          {formError}
        </p>
      ) : null}

      <Button type="submit" className="w-full" loading={isSubmitting}>
        Sign in
      </Button>
    </form>
  )
}
