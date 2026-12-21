import { ArrowRight, Check, MessageCircle } from "lucide-react"

interface LandingCtaProps {
  name: string
  trialHref: string
  trialLabel: string
  onStartTrial?: () => void
  onContact?: () => void
}

export function LandingCta({
  name,
  trialHref,
  trialLabel,
  onStartTrial,
  onContact,
}: LandingCtaProps) {
  return (
    <section className="border-b border-slate-200 bg-white py-20 sm:py-24">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid overflow-hidden rounded-lg border border-slate-950 bg-slate-950 text-white lg:grid-cols-[1.3fr_1fr]">
          <div className="px-6 py-12 sm:px-10 lg:px-14 lg:py-14">
            <p className="text-caption font-medium text-brand-400">
              Ready when you are
            </p>
            <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Take your repair counter digital today.
            </h2>
            <p className="mt-4 max-w-lg text-base leading-7 text-slate-300">
              Start a free trial with {name}, or message us and we will show you
              how it fits your shop.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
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
                className="inline-flex h-11 items-center justify-center gap-2 rounded-control bg-brand-600 px-5 text-body-medium text-white transition-colors hover:bg-brand-700"
              >
                {trialLabel}
                <ArrowRight className="size-4" aria-hidden />
              </a>

              {onContact ? (
                <button
                  type="button"
                  onClick={onContact}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-control border border-slate-700 px-5 text-body-medium text-white transition-colors hover:border-slate-500 hover:bg-slate-900"
                >
                  <MessageCircle className="size-4" aria-hidden />
                  Chat with us
                </button>
              ) : null}
            </div>
          </div>

          <ul className="flex flex-col justify-center divide-y divide-slate-800 border-t border-slate-800 px-6 py-6 sm:px-10 lg:border-t-0 lg:border-l lg:px-12">
            {[
              "Setup help for your shop and branding",
              "Your logo on every invoice and PDF",
              "No card required to start",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-3 py-4 text-body text-slate-300"
              >
                <Check className="size-4 shrink-0 text-brand-400" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}