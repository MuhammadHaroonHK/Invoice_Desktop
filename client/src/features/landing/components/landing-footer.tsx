import { Mail, MessageCircle, Phone } from "lucide-react"

import { AppLogo } from "@/components/shared/app-logo"

interface LandingFooterProps {
  name: string
  logoUrl: string | null
  supportEmail: string
  supportPhone: string
  workspaceHref: string
  workspaceLabel: string
  onContact: () => void
}

const productLinks = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
]

export function LandingFooter({
  name,
  logoUrl,
  supportEmail,
  supportPhone,
  workspaceHref,
  workspaceLabel,
  onContact,
}: LandingFooterProps) {
  return (
    <footer className="border-t border-white/10 bg-slate-950 text-white">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <AppLogo
            tone="on-dark"
            size="lg"
            name={name}
            logoUrl={logoUrl}
            subtitle="Repair shop billing"
          />
          <p className="mt-5 max-w-sm text-body leading-6 text-slate-400">
            A simple cloud workspace for repair shops: branded invoices, spare
            parts, payments, reports and multi-shop access.
          </p>
        </div>

        <div>
          <h2 className="text-caption-medium text-white">Product</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {productLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="text-body text-slate-400 transition-colors hover:text-white"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-caption-medium text-white">Support</h2>
          <ul className="mt-4 flex flex-col gap-3">
            <li>
              <button
                type="button"
                onClick={onContact}
                className="inline-flex items-center gap-2 text-body text-slate-400 transition-colors hover:text-white"
              >
                <MessageCircle className="size-4" aria-hidden />
                Chat with us
              </button>
            </li>
            {supportEmail ? (
              <li>
                <a
                  href={`mailto:${supportEmail}`}
                  className="inline-flex items-center gap-2 text-body text-slate-400 transition-colors hover:text-white"
                >
                  <Mail className="size-4" aria-hidden />
                  {supportEmail}
                </a>
              </li>
            ) : null}
            {supportPhone ? (
              <li>
                <a
                  href={`tel:${supportPhone.replace(/\s/g, "")}`}
                  className="inline-flex items-center gap-2 text-body text-slate-400 transition-colors hover:text-white"
                >
                  <Phone className="size-4" aria-hidden />
                  {supportPhone}
                </a>
              </li>
            ) : null}
          </ul>
        </div>

        <div>
          <h2 className="text-caption-medium text-white">Account</h2>
          <ul className="mt-4 flex flex-col gap-3">
            <li>
              <a
                href={workspaceHref}
                className="text-body text-slate-400 transition-colors hover:text-white"
              >
                {workspaceLabel}
              </a>
            </li>
            <li>
              <a
                href="#top"
                className="text-body text-slate-400 transition-colors hover:text-white"
              >
                Back to top
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-caption text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} {name}. All rights reserved.
          </p>
          <p>Built for repair shops that want less paperwork.</p>
        </div>
      </div>
    </footer>
  )
}
