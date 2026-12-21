import {
  CalendarClock,
  FileText,
  Printer,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"

import { AppLogo } from "@/components/shared/app-logo"
import { Button } from "@/components/ui/button"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import { getErrorMessage } from "@/lib/http"

import { useStartTrial } from "../hooks/use-desktop-session"

const highlights = [
  {
    icon: FileText,
    title: "Invoices & payments",
    description: "Create invoices, record partial payments and track balances.",
  },
  {
    icon: Printer,
    title: "PDF & printing",
    description: "Download or print professional invoices without internet.",
  },
  {
    icon: ShieldCheck,
    title: "Stored locally",
    description: "Your shop data stays on this computer, in a local database.",
  },
] as const

export function TrialWelcomePage() {
  const startTrial = useStartTrial()
  useDocumentTitle("Welcome — PrintFix")

  async function handleStartTrial() {
    try {
      await startTrial.mutateAsync()
    } catch (error) {
      toast.error("Could not start your free trial", {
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

      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/10 bg-white text-slate-900 shadow-[0_30px_100px_-20px_rgba(0,0,0,0.75)] lg:grid-cols-[1.05fr_0.95fr]">
        <div className="p-6 sm:p-8 lg:p-10">
          <AppLogo
            tone="default"
            size="lg"
            name="PrintFix"
            subtitle="Offline billing for your shop"
          />

          <div className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-primary-subtle px-3 py-1 text-caption-medium text-primary">
            <Sparkles className="size-3.5" aria-hidden />
            Desktop edition · fully offline
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance text-slate-950 sm:text-4xl">
            Start your 7-day free trial
          </h1>
          <p className="mt-3 max-w-md text-body leading-6 text-slate-600">
            No email address, account or internet connection needed. Click
            below and set up your shop in seconds.
          </p>

          <Button
            type="button"
            size="lg"
            className="mt-7 w-full sm:w-auto"
            loading={startTrial.isPending}
            leftIcon={CalendarClock}
            onClick={() => {
              void handleStartTrial()
            }}
          >
            Start 7-day free trial
          </Button>

          <div className="mt-5 flex items-start gap-2.5 rounded-control bg-muted px-3.5 py-3">
            <ShieldCheck
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <p className="text-caption text-muted-foreground">
              The trial is stored locally on this computer. After 7 days the
              app locks, and your shop details, invoices and reports stay safe.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center gap-5 border-t border-border bg-slate-50 p-6 sm:p-8 lg:border-t-0 lg:border-l lg:p-10">
          {highlights.map((item) => {
            const Icon = item.icon

            return (
              <div key={item.title} className="flex items-start gap-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm ring-1 ring-border">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="text-body-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-caption text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
