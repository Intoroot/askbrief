'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Clapperboard,
  Code2,
  FilePlus2,
  FileText,
  FolderKanban,
  Inbox,
  LayoutGrid,
  Megaphone,
  Palette,
  Shapes,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { TEMPLATES } from '@/lib/briefs/templates'
import { SERVICE_TYPES, createWorkspace, type ServiceType } from '@/lib/local-workspace'

const serviceIcons: Record<ServiceType, LucideIcon> = {
  Design: Palette,
  'Video Editing': Clapperboard,
  Development: Code2,
  Photography: Camera,
  Marketing: Megaphone,
  Other: Shapes,
}

const tour: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: LayoutGrid, title: 'Overview', text: 'Your numbers, recent work and what needs attention.' },
  { icon: FileText, title: 'My Briefs', text: 'Every brief you’ve made, with its link and status.' },
  { icon: FilePlus2, title: 'Create Brief', text: 'Start from a template and change any question.' },
  { icon: Inbox, title: 'Submissions', text: 'Client answers and files, ready to accept or reject.' },
  { icon: FolderKanban, title: 'Projects', text: 'Accepted briefs become projects you can track.' },
]

const STEPS = ['Welcome', 'Workspace', 'Service', 'Tour', 'First brief']
const MAX_LOGO_BYTES = 512 * 1024

const fieldClass =
  'mt-1.5 block w-full rounded-lg border border-app-line bg-app-card px-3 py-2.5 text-sm text-app-text outline-none transition placeholder:text-app-muted focus:border-accent focus:ring-3 focus:ring-accent/20'

export function Onboarding({ email }: { email: string }) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [logo, setLogo] = useState<string | undefined>()
  const [logoError, setLogoError] = useState<string | null>(null)
  const [services, setServices] = useState<ServiceType[]>([])
  const [error, setError] = useState<string | null>(null)

  const firstName = email.split('@')[0]
  const toggleService = (s: ServiceType) => {
    setServices((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))
    setError(null)
  }

  const finish = (href: string) => {
    createWorkspace({
      name: name.trim(),
      serviceType: services[0] ?? 'Other',
      serviceTypes: services.length ? services : undefined,
      description: description.trim() || undefined,
      logo,
    })
    router.push(href)
  }

  const next = () => {
    if (step === 1 && !name.trim()) return setError('Give your workspace a name.')
    if (step === 2 && services.length === 0) return setError('Choose at least one service you offer.')
    setError(null)
    setStep((s) => s + 1)
  }

  return (
    <main className="flex min-h-screen flex-col bg-app text-app-text">
      <header className="flex items-center justify-between px-6 py-5">
        <div className="font-semibold">askbrief</div>
        {step > 0 && step < 4 && name.trim() && (
          <button type="button" onClick={() => setStep(4)} className="text-sm text-app-muted hover:text-app-text">
            Skip to first brief
          </button>
        )}
      </header>

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-12">
        {/* Step indicator */}
        <ol className="mb-10 flex gap-2" aria-label="Setup steps">
          {STEPS.map((label, i) => (
            <li key={label} className="flex-1" aria-current={i === step ? 'step' : undefined}>
              <div className={`h-1 rounded-full transition-colors ${i <= step ? 'bg-accent-strong' : 'bg-app-line'}`} />
              <span className={`mt-2 hidden text-xs sm:block ${i === step ? 'text-app-text' : 'text-app-muted'}`}>{label}</span>
            </li>
          ))}
        </ol>

        <div className="flex-1">
          {step === 0 && (
            <section>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent">
                <Sparkles className="h-6 w-6" aria-hidden />
              </span>
              <h1 className="mt-6 text-3xl font-semibold tracking-tight">Welcome to askbrief, {firstName}</h1>
              <p className="mt-3 max-w-md leading-relaxed text-app-muted">
                Let&apos;s set up your workspace. It takes about a minute, and then you can send your first
                brief to a client.
              </p>
            </section>
          )}

          {step === 1 && (
            <section>
              <h1 className="text-2xl font-semibold tracking-tight">Create your workspace</h1>
              <p className="mt-2 text-app-muted">Your clients see this name and logo on every brief you send.</p>
              <div className="mt-8 flex items-center gap-4">
                <label className="group relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-app-line bg-app-card text-app-muted hover:border-accent">
                  {logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logo} alt="Workspace logo" className="h-full w-full object-cover" />
                  ) : (
                    <Camera className="h-5 w-5" aria-hidden />
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    aria-label="Upload logo"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      if (f.size > MAX_LOGO_BYTES) return setLogoError('Use an image under 512 KB.')
                      setLogoError(null)
                      const reader = new FileReader()
                      reader.onload = () => setLogo(reader.result as string)
                      reader.readAsDataURL(f)
                    }}
                  />
                </label>
                <div className="text-sm">
                  <p className="text-app-text">Logo <span className="text-app-muted">(optional)</span></p>
                  <p className="text-app-muted">PNG, JPG or WEBP.</p>
                  {logoError && <p className="text-red-500">{logoError}</p>}
                </div>
              </div>
              <label className="mt-6 block text-sm font-medium">
                Workspace name
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    setError(null)
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && next()}
                  placeholder="askbrief"
                  className={fieldClass}
                />
              </label>
              <label className="mt-5 block text-sm font-medium">
                Description <span className="font-normal text-app-muted">(optional)</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Brand and logo design for small businesses in Casablanca."
                  className={fieldClass + ' resize-none'}
                />
              </label>
            </section>
          )}

          {step === 2 && (
            <section>
              <h1 className="text-2xl font-semibold tracking-tight">What do you do?</h1>
              <p className="mt-2 text-app-muted">Pick all that apply — we&apos;ll put these templates first. You can still use any template later.</p>
              <div role="group" aria-label="Service types" className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {SERVICE_TYPES.map((s) => {
                  const Icon = serviceIcons[s]
                  const on = services.includes(s)
                  return (
                    <button
                      key={s}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => toggleService(s)}
                      className={`relative flex flex-col items-start gap-3 rounded-xl border p-4 text-left transition ${
                        on ? 'border-accent bg-accent/10 ring-1 ring-accent' : 'border-app-line bg-app-card hover:border-app-muted/50'
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${on ? 'text-accent' : 'text-app-muted'}`} aria-hidden />
                      <span className="text-sm font-medium">{s}</span>
                      {on && <Check className="absolute right-3 top-3 h-4 w-4 text-accent" aria-hidden />}
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {step === 3 && (
            <section>
              <h1 className="text-2xl font-semibold tracking-tight">A quick look around</h1>
              <p className="mt-2 text-app-muted">Everything lives in the sidebar. Here&apos;s what each part does.</p>
              <ul className="mt-8 divide-y divide-app-line overflow-hidden rounded-xl border border-app-line bg-app-card">
                {tour.map(({ icon: Icon, title, text }) => (
                  <li key={title} className="flex items-start gap-4 px-5 py-4">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                    <div>
                      <p className="text-sm font-medium">{title}</p>
                      <p className="text-sm text-app-muted">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {step === 4 && (
            <section>
              <h1 className="text-2xl font-semibold tracking-tight">Create your first brief</h1>
              <p className="mt-2 text-app-muted">Pick a template. You can change every question afterwards.</p>
              <div className="mt-8 space-y-3">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => finish(`/dashboard/briefs/new/${t.slug}`)}
                    className="group flex w-full items-center gap-4 rounded-xl border border-app-line bg-app-card p-4 text-left transition hover:border-accent"
                  >
                    <FileText className="h-5 w-5 shrink-0 text-accent" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{t.name}</span>
                      <span className="block truncate text-sm text-app-muted">{t.blurb}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-app-muted transition group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden />
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => finish('/dashboard')} className="mt-6 text-sm text-app-muted hover:text-app-text">
                I&apos;ll do it later, take me to the dashboard
              </button>
            </section>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-6 text-sm text-red-500">
            {error}
          </p>
        )}

        {step < 4 && (
          <div className="mt-8 flex items-center justify-between">
            {step > 0 ? (
              <button type="button" onClick={() => setStep((s) => s - 1)} className="d-btn py-2">
                <ArrowLeft className="h-4 w-4" aria-hidden /> Back
              </button>
            ) : (
              <Link href="/dashboard" className="text-sm text-app-muted hover:text-app-text">
                Set up later
              </Link>
            )}
            <button type="button" onClick={next} className="d-btn-primary px-5 py-2">
              {step === 0 ? 'Get started' : 'Continue'} <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
