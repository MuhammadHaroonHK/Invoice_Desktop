import { ArrowRight, Menu, X } from "lucide-react"
import { useState, type MouseEvent } from "react"

import { AppLogo } from "@/components/shared/app-logo"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface LandingHeaderProps {
  name: string
  logoUrl: string | null
  workspaceHref: string
  workspaceLabel: string
  trialHref: string
  trialLabel: string
  onStartTrial?: () => void
}

const navItems = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
]

export function LandingHeader({
  name,
  logoUrl,
  workspaceHref,
  workspaceLabel,
  trialHref,
  trialLabel,
  onStartTrial,
}: LandingHeaderProps) {
  const [open, setOpen] = useState(false)

  function handleTrialClick(event: MouseEvent<HTMLAnchorElement>) {
    if (onStartTrial) {
      event.preventDefault()
      onStartTrial()
    }

    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[72px] lg:px-8">
        <a
          href="#top"
          className="min-w-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          aria-label={`${name} home`}
        >
          <AppLogo
            tone="default"
            size="md"
            name={name}
            logoUrl={logoUrl}
            subtitle="Repair shop billing"
          />
        </a>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Landing page">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-body-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Button asChild variant="ghost" size="sm">
            <a href={workspaceHref}>{workspaceLabel}</a>
          </Button>
          <Button asChild variant="primary" size="sm">
            <a
              href={trialHref}
              target={
                !onStartTrial && trialHref.startsWith("http")
                  ? "_blank"
                  : undefined
              }
              rel={
                !onStartTrial && trialHref.startsWith("http")
                  ? "noreferrer"
                  : undefined
              }
              onClick={handleTrialClick}
            >
              {trialLabel}
              <ArrowRight aria-hidden />
            </a>
          </Button>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </Button>
      </div>

      <div
        className={cn(
          "border-t border-slate-200 bg-white px-4 py-4 sm:px-6 lg:hidden",
          open ? "block" : "hidden",
        )}
      >
        <nav className="flex flex-col gap-1" aria-label="Landing page">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="rounded-control px-3 py-2.5 text-body-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3">
          <Button asChild variant="secondary" size="md">
            <a href={workspaceHref}>{workspaceLabel}</a>
          </Button>
          <Button asChild variant="primary" size="md">
            <a
              href={trialHref}
              target={
                !onStartTrial && trialHref.startsWith("http")
                  ? "_blank"
                  : undefined
              }
              rel={
                !onStartTrial && trialHref.startsWith("http")
                  ? "noreferrer"
                  : undefined
              }
              onClick={handleTrialClick}
            >
              {trialLabel}
              <ArrowRight aria-hidden />
            </a>
          </Button>
        </div>
      </div>
    </header>
  )
}
