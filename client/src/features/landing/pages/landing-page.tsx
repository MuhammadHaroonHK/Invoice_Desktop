import { useEffect, useState } from "react"
import { useLocation } from "react-router-dom"

import { routes } from "@/config/routes"
import { isTrialExpired, useAuth } from "@/features/auth"
import { useBranding } from "@/features/branding"
import { useDocumentTitle } from "@/lib/hooks/use-document-title"
import {
  defaultPlatformPricing,
  type PlatformPlanPricing,
} from "@/lib/platform-pricing"

import { LandingCta } from "../components/landing-cta"
import { LandingFaq } from "../components/landing-faq"
import { LandingFooter } from "../components/landing-footer"
import { LandingHeader } from "../components/landing-header"
import { LandingHero } from "../components/landing-hero"
import { LandingPricing } from "../components/landing-pricing"
import {
  LandingFeatures,
  LandingSteps,
  LandingUseCases,
  LandingWorkflow,
} from "../components/landing-sections"
import { TrialSignupDialog } from "../components/trial-signup-dialog"
import { PlanPurchaseDialog } from "../components/plan-purchase-dialog"
import {
  planPaymentKeyFromPlanType,
  type PlanPaymentKey,
} from "@/lib/plan-payment"
import { openSupportChat, type SupportTopic } from "@/lib/support-chat"

/**
 * Public marketing page. Every brand/contact/price value comes from the
 * platform settings singleton, so an admin change appears here immediately.
 */
export function LandingPage() {
  const { platform } = useBranding()
  const { user } = useAuth()
  const { hash } = useLocation()
  const [signupOpen, setSignupOpen] = useState(false)
  const [purchasePlan, setPurchasePlan] = useState<{
    key: PlanPaymentKey
    plan: PlatformPlanPricing
  } | null>(null)
  const [signupPurchasePlan, setSignupPurchasePlan] = useState<{
    key: PlanPaymentKey
    plan: PlatformPlanPricing
  } | null>(null)

  const pricing = platform.pricing ?? defaultPlatformPricing
  const expiredShop = isTrialExpired(user)
  const activePlanKey =
    user?.plan &&
    user.plan !== "trial" &&
    (user.plan === "lifetime" ||
      (user.planExpiresAt && Date.parse(user.planExpiresAt) > Date.now()))
      ? planPaymentKeyFromPlanType(user.plan)
      : null
  const trialDays = pricing.trialDays
  const contactHref = platform.supportEmail
    ? `mailto:${platform.supportEmail}`
    : "#pricing"
  const canSelfSignup = Boolean(!user && trialDays > 0)
  const trialHref = "#pricing"
  const trialLabel = user
    ? user.shopId
      ? expiredShop
        ? "Buy a plan"
        : "Upgrade plan"
      : "Choose a plan"
    : trialDays > 0
      ? `Start ${trialDays}-day free trial`
      : "Book a free demo"

  const workspaceHref = user
    ? user.shopId
      ? routes.dashboard
      : routes.adminOverview
    : routes.login
  const workspaceLabel = user
    ? user.shopId
      ? "Open dashboard"
      : "Open console"
    : "Sign in"

  function openChat(topic: SupportTopic = "other", message?: string) {
    openSupportChat({ topic, message })
  }

  function startTrialSignup() {
    setSignupPurchasePlan(null)
    setSignupOpen(true)
  }

  const onStartTrial = canSelfSignup
    ? startTrialSignup
    : !user && trialDays === 0
      ? () =>
          openChat(
            "demo",
            `Hi, I would like a free demo of ${platform.name} for my shop.`,
          )
      : undefined

  function startPlanPurchase(key: PlanPaymentKey, plan: PlatformPlanPricing) {
    if (!user) {
      setSignupPurchasePlan({ key, plan })
      setSignupOpen(true)
      return
    }

    setPurchasePlan({ key, plan })
  }

  function continueSignupPurchase() {
    if (!signupPurchasePlan) return

    setSignupOpen(false)
    setPurchasePlan(signupPurchasePlan)
    setSignupPurchasePlan(null)
  }

  useDocumentTitle(`${platform.name} — Repair shop billing`)

  useEffect(() => {
    if (!hash) return

    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById(hash.slice(1))
        ?.scrollIntoView({ behavior: "smooth", block: "start" })
    })

    return () => window.cancelAnimationFrame(frame)
  }, [hash])

  return (
    <div className="min-h-dvh bg-white">
      <LandingHeader
        name={platform.name}
        logoUrl={platform.logoUrl}
        workspaceHref={workspaceHref}
        workspaceLabel={workspaceLabel}
        trialHref={trialHref}
        trialLabel={trialLabel}
        onStartTrial={onStartTrial}
      />

      <LandingHero
        name={platform.name}
        logoUrl={platform.logoUrl}
        trialHref={trialHref}
        trialLabel={trialLabel}
        trialDays={trialDays}
        onStartTrial={onStartTrial}
        onContact={() => openChat("other")}
      />

      <LandingFeatures />
      <LandingWorkflow />
      <LandingUseCases onContact={() => openChat("other")} />
      <LandingSteps />
      <LandingPricing
        pricing={pricing}
        trialDays={trialDays}
        contactHref={contactHref}
        isPublicVisitor={!user}
        activePlanKey={activePlanKey}
        onStartTrial={canSelfSignup ? startTrialSignup : undefined}
        onContact={() =>
          openChat(
            "pricing",
            "Hi, I would like help choosing the right plan for my shop.",
          )
        }
        onBuyPlan={!user || user.shopId ? startPlanPurchase : undefined}
      />
      <LandingFaq onContact={() => openChat("other")} />
      <LandingCta
        name={platform.name}
        trialHref={trialHref}
        trialLabel={trialLabel}
        onStartTrial={onStartTrial}
        onContact={() => openChat("other")}
      />

      <LandingFooter
        name={platform.name}
        logoUrl={platform.logoUrl}
        supportEmail={platform.supportEmail}
        supportPhone={platform.supportPhone}
        workspaceHref={workspaceHref}
        workspaceLabel={workspaceLabel}
        onContact={() => openChat("other")}
      />

      <TrialSignupDialog
        open={signupOpen}
        onOpenChange={(open) => {
          setSignupOpen(open)
          if (!open) setSignupPurchasePlan(null)
        }}
        trialDays={trialDays}
        onPurchaseReady={
          signupPurchasePlan ? continueSignupPurchase : undefined
        }
      />
      <PlanPurchaseDialog
        selection={purchasePlan}
        currency={pricing.currency}
        onOpenChange={(open) => {
          if (!open) setPurchasePlan(null)
        }}
      />
    </div>
  )
}
