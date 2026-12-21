import { MessageCircle, Plus } from "lucide-react"

import { landingFaqs } from "../model/landing-content"

export function LandingFaq({ onContact }: { onContact: () => void }) {
  return (
    <section id="faq" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16 lg:px-8">
        <div>
          <p className="text-overline text-brand-600 uppercase">FAQ</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600">
            Have another question? Start a chat and our team will reply here.
          </p>

          <button
            type="button"
            onClick={onContact}
            className="mt-6 inline-flex items-center gap-2 rounded-control bg-emerald-400 px-4 py-2.5 text-body-medium text-slate-950 transition-colors hover:bg-emerald-300"
          >
            <MessageCircle className="size-4" aria-hidden />
            Chat with us
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {landingFaqs.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-2xl border border-slate-200 bg-slate-50/60 px-5 py-4 transition-colors open:border-brand-200 open:bg-white"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-body-medium text-slate-950 [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200 transition-transform group-open:rotate-45">
                  <Plus className="size-4" aria-hidden />
                </span>
              </summary>
              <p className="mt-3 max-w-2xl text-body leading-6 text-slate-600">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
