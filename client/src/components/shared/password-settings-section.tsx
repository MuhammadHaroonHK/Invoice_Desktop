import type { UseFormReturn } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { PasswordFormValues } from "@/lib/validation/account"
import { PasswordGenerator } from "./password-generator"

interface PasswordSettingsSectionProps {
  form: UseFormReturn<PasswordFormValues>
  isPending: boolean
  onSubmit: (values: PasswordFormValues) => void | Promise<void>
}

/** Shared password form used by shop and platform settings. */
export function PasswordSettingsSection({
  form,
  isPending,
  onSubmit,
}: PasswordSettingsSectionProps) {
  return (
    <section className="surface-card overflow-hidden">
      <div className="px-6 py-5">
        <h2 className="text-h2 text-foreground">Change password</h2>
        <p className="mt-1 text-caption text-muted-foreground">
          Enter your current password, then choose a new one. You will be signed
          out after the change.
        </p>
      </div>
      <div className="h-px w-full bg-border" aria-hidden />

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-5 p-6"
      >
        <Input
          label="Current password"
          type="password"
          autoComplete="current-password"
          error={form.formState.errors.currentPassword?.message}
          {...form.register("currentPassword")}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            helperText="At least 8 characters."
            error={form.formState.errors.newPassword?.message}
            {...form.register("newPassword")}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            error={form.formState.errors.confirmPassword?.message}
            {...form.register("confirmPassword")}
          />
          <PasswordGenerator
            value={form.watch("newPassword")}
            disabled={isPending}
            onGenerate={(password) => {
              form.setValue("newPassword", password, {
                shouldDirty: true,
                shouldValidate: true,
              })
              form.setValue("confirmPassword", password, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }}
          />
        </div>

        <div className="flex justify-end border-t border-border pt-5">
          <Button type="submit" variant="primary" loading={isPending}>
            Update password
          </Button>
        </div>
      </form>
    </section>
  )
}
