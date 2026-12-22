import { Paperclip } from 'lucide-react'
import { appUrl } from '@/lib/urls'

// Illustrative brief, as a client would see it. Decorative (aria-hidden).
function BriefSheet() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[460px] lg:mx-0">
      {/* sheets underneath */}
      <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-[2.5deg] rounded-md border border-line bg-canvas" />
      <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rotate-[1deg] rounded-md border border-line bg-white" />

      <div className="relative rounded-md border border-line bg-white px-7 pb-7 pt-6 shadow-[0_18px_40px_-24px_rgba(28,36,32,0.35)]">
        <div className="flex items-center gap-3 border-b border-line pb-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
            SI
          </span>
          <div className="leading-tight">
            <p className="text-sm font-medium">Salma Idrissi</p>
            <p className="text-xs text-gray-500">Brand designer, Casablanca</p>
          </div>
        </div>

        <h2 className="mt-5 text-xl font-semibold tracking-tight">Logo design brief</h2>
        <p className="mt-1 text-sm text-gray-500">Takes about 10 minutes. Fields with * are required.</p>

        <dl className="mt-6 space-y-5 text-sm">
          <div>
            <dt className="font-medium">Business name *</dt>
            <dd className="mt-1.5 border-b border-line pb-1.5">Atlas Coffee Roasters</dd>
          </div>
          <div>
            <dt className="font-medium">What does your business do, in one sentence? *</dt>
            <dd className="mt-1.5 border-b border-line pb-1.5">Small-batch roastery and café in Marrakech.</dd>
          </div>
          <div>
            <dt className="font-medium">Which words should describe the logo?</dt>
            <dd className="mt-2 flex flex-wrap gap-1.5">
              {['Warm', 'Crafted', 'Minimal', 'Playful', 'Bold'].map((w, i) => (
                <span
                  key={w}
                  className={`rounded px-2.5 py-1 text-xs ${
                    i < 2 ? 'bg-brand-100 font-medium text-brand-700' : 'border border-line text-gray-500'
                  }`}
                >
                  {w}
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="font-medium">Logos or references you like</dt>
            <dd className="mt-2 flex flex-wrap gap-2 text-xs text-gray-600">
              <span className="inline-flex items-center gap-1.5 rounded border border-line px-2 py-1">
                <Paperclip className="h-3 w-3" /> references.pdf
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-line px-2 py-1">
                <Paperclip className="h-3 w-3" /> old-sign.jpg
              </span>
            </dd>
          </div>
          <div>
            <dt className="font-medium">When do you need the final files?</dt>
            <dd className="mt-1.5 border-b border-brand-600 pb-1.5">
              Before we open in March
              <span className="caret" />
            </dd>
          </div>
        </dl>

        <div className="mt-7 flex items-center justify-between">
          <p className="text-xs text-gray-500">Saved as you type</p>
          <span className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white">Submit brief</span>
        </div>
      </div>
    </div>
  )
}

export function Hero() {
  return (
    <section className="overflow-x-clip">
      <div className="mx-auto grid max-w-6xl items-center gap-16 px-4 pb-24 pt-16 sm:px-6 md:pt-24 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="max-w-[12ch] text-5xl font-semibold leading-[1.02] tracking-[-0.035em] sm:text-[4.25rem]">
            Get the details you need before starting the work.
          </h1>
          <p className="mt-7 max-w-[46ch] text-lg leading-relaxed text-gray-600">
            Send your client a brief instead of twenty messages. They answer in one place, without
            creating an account, and you start with everything you asked for.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href={appUrl('/signup')} className="btn-primary px-5 py-3 text-base">
              Get started
            </a>
          </div>
        </div>
        <BriefSheet />
      </div>
    </section>
  )
}
