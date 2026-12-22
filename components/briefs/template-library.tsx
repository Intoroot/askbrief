'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Calendar, FileText, LayoutTemplate, Lock, Search, X } from 'lucide-react'
import { TEMPLATES } from '@/lib/briefs/templates'
import type { Question } from '@/lib/briefs/types'
import { preferredCategories, useLocalWorkspace } from '@/lib/local-workspace'

const TONES = [
  'from-emerald-500/30 to-emerald-500/5',
  'from-sky-500/30 to-sky-500/5',
  'from-fuchsia-500/30 to-fuchsia-500/5',
  'from-amber-500/30 to-amber-500/5',
  'from-violet-500/30 to-violet-500/5',
]

/** Browse brief templates: search, category filter, and a grid of template cards. */
export function TemplateLibrary({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [previewSlug, setPreviewSlug] = useState<string | null>(null)
  const ws = useLocalWorkspace()
  const pref = preferredCategories(ws)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // On open, start on the user's specialty when they have exactly one; else show all.
  useEffect(() => {
    if (open) setCat(pref.length === 1 ? pref[0] : 'all')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!open) return null

  // Categories: all, then the user's specialties first, then the rest.
  const allCats = Array.from(new Set(TEMPLATES.map((t) => t.tags[0])))
  const prefCats = pref.filter((c) => allCats.includes(c))
  const categories = ['all', ...prefCats, ...allCats.filter((c) => !prefCats.includes(c))]
  const query = q.trim().toLowerCase()
  const filtered = TEMPLATES.filter(
    (t) =>
      (cat === 'all' || t.tags.includes(cat)) &&
      (!query || t.name.toLowerCase().includes(query) || t.blurb.toLowerCase().includes(query) || t.tags.some((tag) => tag.toLowerCase().includes(query))),
  ).sort((a, b) => (pref.includes(a.tags[0]) ? 0 : 1) - (pref.includes(b.tags[0]) ? 0 : 1))

  return (
    <>
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/50 p-4 pt-[6vh]" onMouseDown={onClose}>
      <div
        className="flex h-[82vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-app-line bg-app-raised shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-4 border-b border-app-line px-5 py-4">
          <h2 className="text-lg font-semibold text-app-text">Templates</h2>
          <label className="flex flex-1 items-center gap-2 rounded-lg border border-app-line bg-app-card px-3 py-2 text-sm">
            <Search className="h-4 w-4 text-app-muted" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a template" aria-label="Find a template" className="w-full bg-transparent text-app-text outline-none placeholder:text-app-muted" />
          </label>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-app-muted transition hover:bg-app-hover hover:text-app-text">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          <nav aria-label="Template categories" className="hidden w-48 shrink-0 overflow-y-auto border-r border-app-line p-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:block">
            <p className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-app-muted/70">Categories</p>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm capitalize transition ${
                  cat === c ? 'bg-app-hover font-medium text-app-text' : 'text-app-muted hover:bg-app-hover hover:text-app-text'
                }`}
              >
                {c === 'all' ? 'All templates' : c}
              </button>
            ))}
          </nav>

          <div className="min-w-0 flex-1 overflow-y-auto p-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((t, i) => (
                <div key={t.slug} className="group overflow-hidden rounded-xl border border-app-line bg-app-card transition hover:border-accent">
                  <div className={`relative flex h-28 items-center justify-center bg-gradient-to-br ${TONES[i % TONES.length]}`}>
                    <LayoutTemplate className="h-7 w-7 text-app-text/70" aria-hidden />
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => setPreviewSlug(t.slug)}
                        className="rounded-lg bg-app-raised/90 px-3 py-1.5 text-xs font-medium text-app-text transition hover:bg-app-raised"
                      >
                        Preview
                      </button>
                      <Link href={`/dashboard/briefs/new/${t.slug}`} onClick={onClose} className="rounded-lg bg-accent-strong px-3 py-1.5 text-xs font-medium text-white transition hover:bg-accent">
                        + Use template
                      </Link>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="font-medium text-app-text">{t.name}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-app-muted">{t.blurb}</p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-app-muted">
                      <FileText className="h-3.5 w-3.5" aria-hidden /> {t.content.questions.length} questions
                    </p>
                  </div>
                </div>
              ))}
            </div>
            {filtered.length === 0 && <p className="py-16 text-center text-sm text-app-muted">No templates match “{q}”.</p>}
          </div>
        </div>
      </div>
    </div>
    {previewSlug && <TemplatePreview slug={previewSlug} onClose={() => setPreviewSlug(null)} onUsed={onClose} />}
    </>
  )
}

const SHORT_SAMPLES = ['Acme Studio', 'Bright Lane Co.', 'Lumen Labs', 'Northwind', 'Maple & Co.']
const sampleText = (q: Question, idx: number) =>
  q.type === 'email' ? 'hello@studio.com' : q.type === 'phone' ? '+1 (555) 014-2277' : SHORT_SAMPLES[idx % SHORT_SAMPLES.length]

/** A faux, filled-in form field that mirrors each question type — the canvas looks like a real submission. */
function FieldPreview({ q, idx }: { q: Question; idx: number }) {
  if (q.type === 'long_text')
    return (
      <div className="rounded-lg border border-app-line bg-app-bg p-3 text-sm leading-relaxed text-app-muted">
        A short, friendly description of the business and what makes it stand out from everyone else on the block.
      </div>
    )
  if (q.type === 'file')
    return (
      <div className="flex items-center gap-2.5 rounded-lg border border-app-line bg-app-bg px-3 py-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent/15 text-accent">
          <FileText className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-app-text">brand-references.pdf</p>
          <p className="text-[11px] text-app-muted">2.4 MB</p>
        </div>
        <X className="h-4 w-4 shrink-0 text-app-muted" aria-hidden />
      </div>
    )
  if (q.type === 'date')
    return (
      <div className="flex h-9 items-center gap-2 rounded-lg border border-app-line bg-app-bg px-3 text-sm text-app-text">
        <Calendar className="h-4 w-4 text-app-muted" aria-hidden /> Mar 14, 2026
      </div>
    )
  if (q.type === 'single_choice' || q.type === 'multiple_choice') {
    const round = q.type === 'single_choice'
    return (
      <div className="space-y-1.5">
        {(q.options ?? []).map((o, i) => {
          const on = i === 0
          return (
            <div
              key={o}
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${
                on ? 'border-accent bg-accent/10 text-app-text' : 'border-app-line text-app-muted'
              }`}
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center border ${round ? 'rounded-full' : 'rounded'} ${
                  on ? 'border-accent bg-accent-strong' : 'border-app-line'
                }`}
              >
                {on && <span className={`h-1.5 w-1.5 bg-white ${round ? 'rounded-full' : 'rounded-sm'}`} />}
              </span>
              {o}
            </div>
          )
        })}
      </div>
    )
  }
  return (
    <div className="flex h-9 items-center rounded-lg border border-app-line bg-app-bg px-3 text-sm text-app-text">
      {sampleText(q, idx)}
    </div>
  )
}

function TemplatePreview({ slug, onClose, onUsed }: { slug: string; onClose: () => void; onUsed: () => void }) {
  const t = TEMPLATES.find((x) => x.slug === slug)
  if (!t) return null
  const use = () => {
    onClose()
    onUsed()
  }
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4" onMouseDown={onClose}>
      <div
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-app-line bg-app-raised shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="flex items-center justify-between border-b border-app-line px-4 py-3">
          <button type="button" onClick={onClose} className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-app-text transition hover:bg-app-hover">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to all templates
          </button>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-app-muted transition hover:bg-app-hover hover:text-app-text">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {/* body */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* preview canvas */}
          <div className="relative min-h-0 flex-1 overflow-y-auto bg-gradient-to-b from-app-bg to-app-raised p-6 md:p-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="pointer-events-none absolute inset-x-6 top-4 h-40 rounded-full bg-accent/10 blur-3xl" />
            <div className="relative mx-auto max-w-md overflow-hidden rounded-2xl border border-app-line bg-app-card shadow-2xl shadow-black/40">
              {/* window chrome */}
              <div className="flex items-center gap-2 border-b border-app-line bg-app-raised px-4 py-2.5">
                <span className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                </span>
                <div className="mx-auto flex items-center gap-1.5 rounded-md bg-app-bg px-3 py-1 text-[11px] text-app-muted">
                  <Lock className="h-3 w-3" aria-hidden /> {typeof window !== 'undefined' ? window.location.host : 'localhost'}/b/{t.slug}
                </div>
              </div>
              <div className="h-1 bg-gradient-to-r from-accent-strong to-accent" />
              <div className="border-b border-app-line px-5 py-4">
                <h3 className="text-lg font-semibold text-app-text">{t.content.title}</h3>
                <p className="mt-1 text-sm text-app-muted">{t.content.description}</p>
              </div>
              <div className="space-y-5 p-5">
                {t.content.questions.map((q, idx) => (
                  <div key={q.id}>
                    <p className="mb-1.5 text-sm font-medium text-app-text">
                      {q.label}
                      {q.required && <span className="text-accent"> *</span>}
                    </p>
                    <FieldPreview q={q} idx={idx} />
                  </div>
                ))}
                <div className="flex h-9 items-center justify-center rounded-lg bg-accent-strong text-sm font-medium text-white">
                  Submit brief
                </div>
              </div>
            </div>
          </div>

          {/* info sidebar */}
          <aside className="w-full shrink-0 overflow-y-auto border-t border-app-line p-6 md:w-80 md:border-l md:border-t-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
              <LayoutTemplate className="h-4 w-4" aria-hidden /> Brief template
            </div>
            <h2 className="font-serif text-3xl leading-tight text-app-text">{t.name}</h2>
            <p className="mt-3 text-sm leading-relaxed text-app-muted">{t.blurb}</p>
            <div className="mt-4 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-strong text-[11px] font-semibold text-white">I</span>
              <span className="text-sm text-app-muted">by askbrief</span>
            </div>

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-app-line bg-app-card p-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                <FileText className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-app-muted">Template</p>
                <p className="truncate text-sm font-medium text-app-text">
                  {t.content.questions.length} questions · Free
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {t.tags.map((tag) => (
                <span key={tag} className="d-tag">
                  {tag}
                </span>
              ))}
            </div>
          </aside>
        </div>

        {/* footer */}
        <div className="flex items-center justify-between gap-3 border-t border-app-line px-5 py-3">
          <button type="button" onClick={onClose} className="text-sm text-app-muted transition hover:text-app-text">
            Back to all templates
          </button>
          <Link href={`/dashboard/briefs/new/${t.slug}`} onClick={use} className="d-btn-primary">
            <LayoutTemplate className="h-4 w-4" aria-hidden /> Use the template
          </Link>
        </div>
      </div>
    </div>
  )
}
