import type { UseFormReturn } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { AccountFormValues } from "@/lib/validation/account"

interface AccountSettingsSectionProps {
  title: string
  description: string
  form: UseFormReturn<AccountFormValues>
  isPending: boolean
  onSubmit: (values: AccountFormValues) => void | Promise<void>
}

/** Shared account form used by shop and platform settings. */
export function AccountSettingsSection({
  title,
  description,
  form,
  isPending,
  onSubmit,
}: AccountSettingsSectionProps) {
  return (
    <section className="surface-card overflow-hidden">
      <div className="px-6 py-5">
        <h2 className="text-h2 text-foreground">{title}</h2>
        <p className="mt-1 text-caption text-muted-foreground">{description}</p>
      </div>
      <div className="h-px w-full bg-border" aria-hidden />

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-5 p-6"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="Full name"
            autoComplete="name"
            error={form.formState.errors.name?.message}
            {...form.register("name")}
          />
          <Input
            label="Username"
            autoComplete="username"
            error={form.formState.errors.username?.message}
            {...form.register("username")}
          />
        </div>

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          error={form.formState.errors.email?.message}
          {...form.register("email")}
        />

        <div className="flex justify-end border-t border-border pt-5">
          <Button type="submit" variant="primary" loading={isPending}>
            Save account
          </Button>
        </div>
      </form>
    </section>
  )
}
