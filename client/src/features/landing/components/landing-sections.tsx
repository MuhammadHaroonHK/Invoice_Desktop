import {
  ArrowRight,
  Check,
  CheckCircle2,
  MessageCircle,
  Wrench,
} from "lucide-react"

import {
  landingFeatures,
  landingSteps,
  landingUseCases,
} from "../model/landing-content"

function SectionHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-caption font-medium text-brand-700">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance text-slate-950 sm:text-[2.25rem] sm:leading-tight">
        {title}
      </h2>
      <p className="mt-4 text-base leading-7 text-slate-600">{description}</p>
    </div>
  )
}

export function LandingFeatures() {
  return (
    <section
      id="features"
      className="scroll-mt-20 border-b border-slate-200 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Features"
          title="Everything your repair counter needs"
          description="From the first repair intake to the final payment, PrintFix keeps the details in one place so your team can focus on the counter."
        />

        <div className="mt-14 grid border-t border-l border-slate-200 sm:grid-cols-2 lg:grid-cols-3">
          {landingFeatures.map((feature) => (
            <article
              key={feature.title}
              className="border-r border-b border-slate-200 p-6 transition-colors hover:bg-slate-50 sm:p-8"
            >
              <feature.icon className="size-5 text-brand-600" aria-hidden />
              <h3 className="mt-5 text-body-medium font-semibold text-slate-950">
                {feature.title}
              </h3>
              <p className="mt-2 text-body leading-6 text-slate-600">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function LandingWorkflow() {
  return (
    <section className="border-b border-slate-200 bg-slate-50 py-20 sm:py-24">
      <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-20 lg:px-8">
        <div>
          <SectionHeader
            eyebrow="One workspace"
            title="From intake to paid, without the paperwork."
            description="Give every repair a job reference, add parts and labour, apply a discount and record a partial payment. The invoice, balance and PDF stay in sync."
          />

          <ul className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
            {[
              "Job reference on every invoice",
              "Parts, labour and discounts",
              "Partial payments and balances",
              "Branded PDF downloads",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-3 py-3 text-body text-slate-700"
              >
                <Check className="size-4 shrink-0 text-brand-600" aria-hidden />
                {item}
              </li>
            ))}
          </ul>

          <a
            href="#pricing"
            className="mt-8 inline-flex items-center gap-1.5 text-body-medium text-slate-950 underline decoration-slate-300 underline-offset-4 transition-colors hover:decoration-slate-950"
          >
            See plans and pricing
            <ArrowRight className="size-4" aria-hidden />
          </a>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <p className="text-[11px] font-medium text-slate-400 uppercase">
                Repair job
              </p>
              <p className="mt-0.5 font-mono text-body-medium text-slate-900">
                JOB-0231
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
              <CheckCircle2 className="size-3" aria-hidden />
              Ready
            </span>
          </div>

          <div className="flex items-start justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-body-medium font-medium text-slate-900">
                HP LaserJet Pro
              </p>
              <p className="text-caption text-slate-500">
                Fuser replacement · 1 device
              </p>
            </div>
            <p className="text-body-medium font-semibold text-slate-900 tabular-nums">
              Rs 6,500
            </p>
          </div>

          <dl className="grid grid-cols-2 divide-x divide-slate-200 border-y border-slate-200 tabular-nums">
            <div className="px-5 py-3">
              <dt className="text-caption text-slate-500">Labour</dt>
              <dd className="mt-0.5 text-body-medium text-slate-900">
                Rs 2,000
              </dd>
            </div>
            <div className="px-5 py-3">
              <dt className="text-caption text-slate-500">Parts</dt>
              <dd className="mt-0.5 text-body-medium text-slate-900">
                Rs 4,500
              </dd>
            </div>
          </dl>

          <div className="space-y-2 px-5 py-4 text-body tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-500">Payment received</span>
              <span className="font-medium text-slate-900">Rs 6,500</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Balance</span>
              <span className="font-semibold text-emerald-700">Rs 0 due</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function LandingUseCases({ onContact }: { onContact: () => void }) {
  return (
    <section className="border-b border-slate-200 bg-white py-20 sm:py-24">
      <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:px-8">
        <div>
          <SectionHeader
            eyebrow="Who it's for"
            title="Built for every repair counter"
            description="A printer workshop, a laptop service desk or a multi-branch electronics store. Every shop gets its own workspace and branding."
          />

          <button
            type="button"
            onClick={onContact}
            className="mt-8 inline-flex items-center gap-2 text-body-medium text-slate-950 underline decoration-slate-300 underline-offset-4 transition-colors hover:decoration-slate-950"
          >
            <MessageCircle className="size-4" aria-hidden />
            Ask us about your shop
          </button>
        </div>

        <ul className="divide-y divide-slate-200 border-y border-slate-200">
          {landingUseCases.map((useCase) => (
            <li key={useCase.title} className="flex items-start gap-4 py-5">
              <useCase.icon
                className="mt-0.5 size-5 shrink-0 text-slate-400"
                aria-hidden
              />
              <div className="min-w-0">
                <h3 className="text-body-medium font-semibold text-slate-950">
                  {useCase.title}
                </h3>
                <p className="mt-1 text-body leading-6 text-slate-600">
                  {useCase.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function LandingSteps() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-b border-slate-200 bg-slate-50 py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="How it works"
          title="Get started in 3 steps"
          description="No complicated installation. We help you set up your shop, services and branding."
        />

        <ol className="mt-14 grid gap-10 lg:grid-cols-3 lg:gap-8">
          {landingSteps.map((step) => (
            <li key={step.number} className="border-t-2 border-slate-900 pt-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-caption text-slate-500">
                  Step {step.number}
                </span>
                <step.icon className="size-4 text-slate-400" aria-hidden />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-950">
                {step.title}
              </h3>
              <p className="mt-2 text-body leading-6 text-slate-600">
                {step.description}
              </p>
            </li>
          ))}
        </ol>

        <p className="mt-12 flex items-center gap-2 text-caption text-slate-500">
          <Wrench className="size-3.5" aria-hidden />
          We can add your logo, services and existing stock for you.
        </p>
      </div>
    </section>
  )
}