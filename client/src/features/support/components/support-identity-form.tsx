import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRight, LockKeyhole, MessageCircle } from "lucide-react"
import { useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import {
  supportIdentityFormSchema,
  type SupportIdentityFormValues,
} from "../model/support"

interface SupportIdentityFormProps {
  initialEmail?: string
  submitting: boolean
  error?: string
  onSubmit: (values: SupportIdentityFormValues) => void
}

export function SupportIdentityForm({
  initialEmail = "",
  submitting,
  error,
  onSubmit,
}: SupportIdentityFormProps) {
  const form = useForm<SupportIdentityFormValues>({
    resolver: zodResolver(supportIdentityFormSchema),
    defaultValues: {
      email: initialEmail,
      phone: "",
    },
  })

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex min-h-0 flex-1 flex-col justify-center space-y-5 overflow-y-auto px-4 py-5 sm:px-5">
        <div className="text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary-subtle text-primary">
            <MessageCircle className="size-5" aria-hidden />
          </span>
          <h2 className="mt-3 text-h3 text-foreground">Start a chat</h2>
          <p className="mx-auto mt-1 max-w-xs text-caption leading-5 text-muted-foreground">
            Enter your email to open the conversation. If you have chatted
            before, use the same email to see your messages.
          </p>
        </div>

        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          autoFocus
          error={form.formState.errors.email?.message}
          {...form.register("email")}
        />

        <Input
          label="Phone (optional)"
          placeholder="e.g. +92 300 1234567"
          autoComplete="tel"
          helperText="Only used if we need to reach you about this chat."
          error={form.formState.errors.phone?.message}
          {...form.register("phone")}
        />

        {error ? (
          <p
            role="alert"
            className="rounded-control bg-danger-surface px-3.5 py-3 text-caption text-danger"
          >
            {error}
          </p>
        ) : null}

        <p className="flex items-start gap-2 text-caption leading-5 text-muted-foreground">
          <LockKeyhole className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Your conversation stays inside this chat. No email is sent.
        </p>
      </div>

      <div className="border-t border-border bg-muted/25 px-4 py-3 sm:px-5">
        <Button
          type="submit"
          variant="primary"
          className="w-full"
          loading={submitting}
          rightIcon={submitting ? undefined : ArrowRight}
        >
          Start chat
        </Button>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-subtle-foreground">
          We usually reply here shortly.
        </p>
      </div>
    </form>
  )
}
