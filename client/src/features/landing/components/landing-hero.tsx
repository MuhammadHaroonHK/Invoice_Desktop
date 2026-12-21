import {
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  ReceiptText,
} from "lucide-react"

import { AppLogo } from "@/components/shared/app-logo"
import { Button } from "@/components/ui/button"
import { landingStats, landingTrustItems } from "../model/landing-content"

interface LandingHeroProps {
  name: string
  logoUrl: string | null
  trialHref: string
  trialLabel: string
  trialDays: number
  onStartTrial?: () => void
  onContact?: () => void
}

function InvoicePreview({
  name,
  logoUrl,
}: {
  name: string
  logoUrl: string | null
}) {
  return (
    <div className="mx-auto w-full max-w-[500px]">
      <div className="rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(15,23,42,0.12)]">
        {/* Window bar */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <div className="flex items-center gap-2 text-caption text-slate-500">
            <ReceiptText className="size-3.5" aria-hidden />
            Invoice preview
          </div>
          <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
            <CheckCircle2 className="size-3" aria-hidden />
            Paid
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <AppLogo
              tone="default"
              size="md"
              showTagline={false}
              name={name}
              logoUrl={logoUrl}
            />
            <div className="text-right">
              <p className="text-[11px] font-medium text-slate-400 uppercase">
                Invoice
              </p>
              <p className="mt-0.5 font-mono text-body-medium text-slate-900">
                INV-2026-0152
              </p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-4 text-body">
            <div>
              <dt className="text-[11px] font-medium text-slate-400 uppercase">
                Billed to
              </dt>
              <dd className="mt-1 font-medium text-slate-900">
                Haroon Traders
              </dd>
              <dd className="text-caption text-slate-500">+92 300 1234567</dd>
            </div>
            <div className="text-right">
              <dt className="text-[11px] font-medium text-slate-400 uppercase">
                Issued
              </dt>
              <dd className="mt-1 text-slate-900">29 Oct 2026</dd>
            </div>
          </dl>

          <table className="mt-6 w-full text-body">
            <thead>
              <tr className="border-y border-slate-200 text-left text-[11px] font-medium text-slate-400 uppercase">
                <th className="py-2 font-medium">Item</th>
                <th className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[
                ["HP LaserJet service", "Rs 3,500"],
                ["Fuser assembly", "Rs 2,800"],
                ["Pickup & delivery", "Rs 500"],
              ].map(([label, amount]) => (
                <tr key={label} className="border-b border-slate-100">
                  <td className="py-2.5 text-slate-600">{label}</td>
                  <td className="py-2.5 text-right text-slate-900">{amount}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 ml-auto flex w-full max-w-[220px] flex-col gap-1.5 text-body tabular-nums">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>Rs 6,800</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Discount</span>
              <span>− Rs 300</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-slate-900 pt-2 text-body-medium font-semibold text-slate-900">
              <span>Total</span>
              <span>Rs 6,500</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function LandingHero({
  name,
  logoUrl,
  trialHref,
  trialLabel,
  trialDays,
  onStartTrial,
  onContact,
}: LandingHeroProps) {
  const stats = landingStats.map((item, index) =>
    index === 1
      ? {
          ...item,
          value: trialDays > 0 ? `${trialDays} days` : "Free demo",
        }
      : item,
  )

  return (
    <section id="top" className="border-b border-slate-200 bg-white">
      <div className="mx-auto grid w-full max-w-7xl gap-14 px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-16 lg:px-8 lg:pt-20 lg:pb-24">
        <div className="max-w-xl">
          <p className="text-caption font-medium text-brand-700">
            {trialDays > 0
              ? `${trialDays}-day free trial · No card required`
              : "Free demo · No card required"}
          </p>

          <h1 className="mt-4 text-4xl leading-[1.1] font-semibold tracking-tight text-balance text-slate-950 sm:text-5xl">
            Billing software for printer and device repair shops.
          </h1>

          <p className="mt-5 text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            {name} handles invoices, spare parts and payments from one screen,
            so your counter spends less time on paperwork and more time on
            repairs.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild variant="accent" size="lg">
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
                onClick={
                  onStartTrial
                    ? (event) => {
                        event.preventDefault()
                        onStartTrial()
                      }
                    : undefined
                }
              >
                {trialLabel}
                <ArrowRight aria-hidden />
              </a>
            </Button>

            {onContact ? (
              <button
                type="button"
                onClick={onContact}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-control border border-slate-300 bg-white px-5 text-body-medium text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                <MessageCircle className="size-4" aria-hidden />
                Chat with us
              </button>
            ) : (
              <a
                href="#pricing"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-control border border-slate-300 bg-white px-5 text-body-medium text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                See pricing
              </a>
            )}
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
            {landingTrustItems.map((item) => (
              <li
                key={item.label}
                className="inline-flex items-center gap-1.5 text-caption text-slate-500"
              >
                <item.icon className="size-3.5 text-slate-400" aria-hidden />
                {item.label}
              </li>
            ))}
          </ul>
        </div>

        <InvoicePreview name={name} logoUrl={logoUrl} />
      </div>

      <div className="border-t border-slate-200">
        <dl className="mx-auto grid w-full max-w-7xl grid-cols-2 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {stats.map((item, index) => (
            <div
              key={item.label}
              className={
                "flex items-center gap-3 py-6 " +
                (index % 2 === 1 ? "pl-6 " : "") +
                (index > 0 ? "lg:border-l lg:border-slate-200 lg:pl-6 " : "") +
                (index % 2 === 1 ? "border-l border-slate-200 " : "") +
                (index < 2 ? "border-b border-slate-200 lg:border-b-0" : "")
              }
            >
              <item.icon
                className="size-4 shrink-0 text-slate-400"
                aria-hidden
              />
              <div className="min-w-0">
                <dd className="text-body-medium font-semibold text-slate-950">
                  {item.value}
                </dd>
                <dt className="truncate text-caption text-slate-500">
                  {item.label}
                </dt>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}