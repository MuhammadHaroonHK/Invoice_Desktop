import { ArrowRight, Check, Info } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  formatPlanPrice,
  type PlatformPlanPricing,
  type PlatformPricing,
} from "@/lib/platform-pricing"
import { planFeatures } from "../model/landing-content"
import {
  planPaymentKeyOrder,
  type PlanPaymentKey,
} from "@/lib/plan-payment"

type PlanKey = keyof typeof planFeatures

const planMeta: Record<
  PlanKey,
  { badge: string | null; highlighted: boolean }
> = {
  monthly: { badge: null, highlighted: false },
  sixMonths: { badge: "Most popular", highlighted: true },
  oneYear: { badge: "Save more", highlighted: false },
  oneTime: { badge: "Best value", highlighted: false },
}

interface LandingPricingProps {
  pricing: PlatformPricing
  trialDays: number
  contactHref: string
  isPublicVisitor: boolean
  /** Paid plan the shop is currently subscribed to, if any. */
  activePlanKey?: PlanPaymentKey | null
  onStartTrial?: () => void
  onContact?: () => void
  onBuyPlan?: (planKey: PlanPaymentKey, plan: PlatformPlanPricing) => void
}

export function LandingPricing({
  pricing,
  trialDays,
  contactHref,
  isPublicVisitor,
  activePlanKey = null,
  onStartTrial,
  onContact,
  onBuyPlan,
}: LandingPricingProps) {
  const plans: Array<{
    key: PlanKey
    plan: PlatformPricing[PlanKey]
    features: readonly string[]
  }> = [
    { key: "monthly", plan: pricing.monthly, features: planFeatures.monthly },
    {
      key: "sixMonths",
      plan: pricing.sixMonths,
      features: planFeatures.sixMonths,
    },
    {
      key: "oneYear",
      plan: pricing.oneYear,
      features: planFeatures.oneYear,
    },
    { key: "oneTime", plan: pricing.oneTime, features: planFeatures.oneTime },
  ]

  return (
    <section
      id="pricing"
      className="scroll-mt-20 border-b border-slate-200 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-caption font-medium text-brand-700">Pricing</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance text-slate-950 sm:text-[2.25rem] sm:leading-tight">
              Choose the plan that fits your shop
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              Pay monthly, every six months, yearly, or once. No hidden fees and
              no surprise add-ons.
            </p>
          </div>

          <p className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-body font-medium text-slate-700">
            <Check className="size-4 text-brand-600" aria-hidden />
            {trialDays > 0
              ? `${trialDays}-day free trial included with every plan`
              : "Free demo available before you choose a plan"}
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:items-stretch">
          {plans.map(({ key, plan, features }) => {
            const meta = planMeta[key]
            const highlighted = meta.highlighted
            const selfSignup = Boolean(onStartTrial)
            const planHref = onBuyPlan || selfSignup ? "#pricing" : contactHref
            const primaryAction =
              trialDays > 0 ? onStartTrial : onContact
            const activePlanRank = activePlanKey
              ? planPaymentKeyOrder[activePlanKey]
              : 0
            const planRank = planPaymentKeyOrder[key]
            const isCurrentPlan = key === activePlanKey
            const isLowerPlan = activePlanRank > planRank
            const purchaseDisabled = Boolean(onBuyPlan) &&
              (isCurrentPlan || isLowerPlan)
            const purchaseLabel = isCurrentPlan
              ? "Current plan"
              : isLowerPlan
                ? "Upgrade only"
                : "Buy"

            return (
              <article
                key={key}
                className={cn(
                  "relative flex flex-col rounded-lg border p-6 sm:p-8",
                  highlighted
                    ? "z-10 border-slate-950 bg-slate-950 text-white shadow-[0_24px_48px_-16px_rgba(15,23,42,0.45)] xl:-my-3 xl:py-10"
                    : "border-slate-200 bg-white",
                )}
              >

                <div className="flex items-center justify-between gap-3">
                  <h3
                    className={cn(
                      "text-body-medium font-semibold",
                      highlighted ? "text-white" : "text-slate-950",
                    )}
                  >
                    {plan.name}
                  </h3>
                  {meta.badge ? (
                    <span
                      className={cn(
                        "rounded border px-1.5 py-0.5 text-[11px] font-medium",
                        highlighted
                          ? "border-brand-500 bg-brand-600 text-white"
                          : "border-slate-200 bg-white text-slate-600",
                      )}
                    >
                      {meta.badge}
                    </span>
                  ) : null}
                </div>

                <p
                  className={cn(
                    "mt-2 min-h-12 text-body leading-6",
                    highlighted ? "text-slate-300" : "text-slate-600",
                  )}
                >
                  {plan.description}
                </p>

                <div className="mt-6 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                  <span
                    className={cn(
                      "text-4xl font-semibold tracking-tight tabular-nums sm:text-[2.5rem] xl:text-4xl 2xl:text-5xl",
                      highlighted ? "text-white" : "text-slate-950",
                    )}
                  >
                    {formatPlanPrice(pricing.currency, plan.price)}
                  </span>
                  <span
                    className={cn(
                      "text-body",
                      highlighted ? "text-slate-400" : "text-slate-500",
                    )}
                  >
                    {plan.period}
                  </span>
                </div>

                {isPublicVisitor ? (
                  <div className="mt-6 grid gap-2">
                    <button
                      type="button"
                      disabled={!primaryAction}
                      onClick={primaryAction}
                      className={cn(
                        "inline-flex h-11 items-center justify-center gap-2 rounded-control px-4 text-body-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                        highlighted
                          ? "bg-brand-600 text-white hover:bg-brand-700"
                          : "border border-slate-300 bg-white text-slate-950 hover:border-slate-400 hover:bg-slate-50",
                      )}
                    >
                      {trialDays > 0 ? "Start free trial" : "Book a free demo"}
                      <ArrowRight className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => onBuyPlan?.(key, plan)}
                      disabled={purchaseDisabled}
                      className={cn(
                        "inline-flex h-11 items-center justify-center gap-2 rounded-control border px-4 text-body-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                        highlighted
                          ? "border-brand-400 bg-white/10 text-white hover:bg-white/20"
                          : "border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100",
                      )}
                    >
                      {purchaseLabel}
                      <ArrowRight className="size-4" aria-hidden />
                    </button>
                  </div>
                ) : (
                  <a
                    href={planHref}
                    aria-disabled={purchaseDisabled || undefined}
                    tabIndex={purchaseDisabled ? -1 : undefined}
                    target={
                      !selfSignup && planHref.startsWith("http")
                        ? "_blank"
                        : undefined
                    }
                    rel={
                      !selfSignup && planHref.startsWith("http")
                        ? "noreferrer"
                        : undefined
                    }
                    onClick={
                      purchaseDisabled
                        ? (event) => event.preventDefault()
                        : selfSignup && onStartTrial
                          ? (event) => {
                              event.preventDefault()
                              onStartTrial()
                            }
                          : onBuyPlan
                            ? (event) => {
                                event.preventDefault()
                                onBuyPlan(key, plan)
                              }
                            : undefined
                    }
                    className={cn(
                      "mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-control px-4 text-body-medium transition-colors",
                      purchaseDisabled && "pointer-events-none opacity-50",
                      highlighted
                        ? "bg-brand-600 text-white hover:bg-brand-700"
                        : "border border-slate-300 bg-white text-slate-950 hover:border-slate-400 hover:bg-slate-50",
                    )}
                  >
                    {purchaseDisabled
                      ? purchaseLabel
                      : onBuyPlan
                        ? "Buy"
                        : key === "oneTime"
                          ? "Talk to us"
                          : selfSignup
                            ? "Start free trial"
                            : "Choose plan"}
                    <ArrowRight className="size-4" aria-hidden />
                  </a>
                )}

                <ul
                  className={cn(
                    "mt-8 flex flex-1 flex-col gap-3 border-t pt-6",
                    highlighted ? "border-white/15" : "border-slate-200",
                  )}
                >
                  {features.map((feature) => (
                    <li
                      key={feature}
                      className={cn(
                        "flex items-start gap-2.5 text-body",
                        highlighted ? "text-slate-200" : "text-slate-700",
                      )}
                    >
                      <Check
                        className={cn(
                          "mt-0.5 size-4 shrink-0",
                          highlighted ? "text-brand-400" : "text-brand-600",
                        )}
                        aria-hidden
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>

        <p className="mt-10 flex max-w-3xl items-start gap-2 text-caption leading-5 text-slate-500">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {onBuyPlan
            ? "After you pay, send your transfer screenshot and your own bank account details to the administrator for verification. Plan activation is handled manually."
            : "Prices are shown for comparison. Contact the administrator to activate a plan."}
        </p>
      </div>
    </section>
  )
}