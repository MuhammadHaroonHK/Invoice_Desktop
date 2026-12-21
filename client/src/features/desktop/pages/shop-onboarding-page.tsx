import { zodResolver } from "@hookform/resolvers/zod"
import { Store } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { AppLogo } from "@/components/shared/app-logo"
import {
  LogoUploadField,
  type UploadedLogo,
} from "@/components/shared/logo-upload-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TextareaField } from "@/components/ui/textarea-field"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { getErrorMessage } from "@/lib/http"
import { uploadImageRequest } from "@/lib/uploads"
import {
  shopProfileFormSchema,
  type ShopProfileFormValues,
} from "@/lib/validation/shop"

import { useSetupShop } from "../hooks/use-desktop-session"

export function ShopOnboardingPage() {
  const setupShop = useSetupShop()
  const [logoValue, setLogoValue] = useState<string | null>(null)

  useDocumentTitle("Set up your shop — PrintFix")

  const form = useForm<ShopProfileFormValues>({
    resolver: zodResolver(shopProfileFormSchema),
    defaultValues: { name: "", phone: "", address: "" },
  })

  function handleLogoChange(next: UploadedLogo | null) {
    setLogoValue(next?.url ?? null)
  }

  async function handleSubmit(values: ShopProfileFormValues) {
    try {
      await setupShop.mutateAsync({
        ...values,
        logoUrl: logoValue,
      })
    } catch (error) {
      toast.error("Could not save your shop", {
        description: getErrorMessage(error),
      })
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-slate-950 px-4 py-10 text-white">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(37,99,235,0.42),transparent_34%),radial-gradient(circle_at_84%_24%,rgba(16,185,129,0.2),transparent_32%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      <div className="relative w-full max-w-2xl rounded-3xl border border-white/10 bg-white p-6 text-slate-900 shadow-[0_30px_100px_-20px_rgba(0,0,0,0.75)] sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <AppLogo
            tone="default"
            size="md"
            name="PrintFix"
            subtitle="Shop setup"
          />
          <span className="hidden items-center gap-1.5 rounded-full bg-success-surface px-3 py-1 text-caption-medium text-success sm:inline-flex">
            <Store className="size-3.5" aria-hidden />
            Trial active
          </span>
        </div>

        <div className="mt-7">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            Set up your shop
          </h1>
          <p className="mt-2 text-body text-slate-600">
            These details appear on your invoices and PDFs. You can change them
            later in Shop settings.
          </p>
        </div>

        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="mt-6 flex flex-col gap-5"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input
              label="Shop name"
              placeholder="e.g. PrintFix Repair Shop"
              autoComplete="organization"
              autoFocus
              error={form.formState.errors.name?.message}
              {...form.register("name")}
            />
            <Input
              label="Phone"
              placeholder="e.g. +92 300 1234567"
              autoComplete="tel"
              error={form.formState.errors.phone?.message}
              {...form.register("phone")}
            />
          </div>

          <TextareaField
            label="Address"
            placeholder="Street, city"
            rows={3}
            error={form.formState.errors.address?.message}
            {...form.register("address")}
          />

          <LogoUploadField
            value={logoValue}
            monogram={form.watch("name").trim().slice(0, 2).toUpperCase() || "PF"}
            disabled={setupShop.isPending}
            onUpload={uploadImageRequest}
            onChange={handleLogoChange}
            successMessage="Logo ready"
            successDescription="It will be used across PrintFix and on your invoices."
          />

          <div className="flex justify-end border-t border-border pt-5">
            <Button
              type="submit"
              size="lg"
              loading={setupShop.isPending}
              className="w-full sm:w-auto"
            >
              Open PrintFix
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
