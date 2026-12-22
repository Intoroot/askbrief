'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LayoutTemplate, PencilLine } from 'lucide-react'
import { TEMPLATES } from '@/lib/briefs/templates'
import { createBlankBrief } from '@/lib/store/db'
import { preferredCategories, useLocalWorkspace } from '@/lib/local-workspace'
import { TemplateLibrary } from './template-library'

const TONES = [
  'from-emerald-500/30 to-emerald-500/5',
  'from-sky-500/30 to-sky-500/5',
  'from-fuchsia-500/30 to-fuchsia-500/5',
  'from-amber-500/30 to-amber-500/5',
  'from-violet-500/30 to-violet-500/5',
]

export function CreateBriefHome() {
  const router = useRouter()
  const [libOpen, setLibOpen] = useState(false)
  const pref = preferredCategories(useLocalWorkspace())
  const featured = [...TEMPLATES].sort((a, b) => (pref.includes(a.tags[0]) ? 0 : 1) - (pref.includes(b.tags[0]) ? 0 : 1)).slice(0, 6)
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl border border-app-line bg-gradient-to-b from-accent/15 to-app-card px-6 pb-6 pt-10 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent-strong text-white">
          <LayoutTemplate className="h-6 w-6" aria-hidden />
        </span>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-app-text">Templates for every kind of brief</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-app-muted">Start from a ready-made brief template, or build your own from scratch.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <button type="button" onClick={() => setLibOpen(true)} className="d-btn-primary">
            Explore the template library
          </button>
          <button type="button" onClick={async () => { const id = await createBlankBrief(); router.push(`/dashboard/briefs/${id}`) }} className="d-btn">
            <PencilLine className="h-4 w-4" aria-hidden /> Start from scratch
          </button>
        </div>
        <div className="mt-8 flex justify-start gap-3 overflow-x-auto pb-1 md:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {featured.map((t, i) => (
            <Link
              key={t.slug}
              href={`/dashboard/briefs/new/${t.slug}`}
              className="w-44 shrink-0 overflow-hidden rounded-xl border border-app-line bg-app-card text-left transition hover:border-accent"
            >
              <div className={`flex h-24 items-center justify-center bg-gradient-to-br ${TONES[i % TONES.length]}`}>
                <LayoutTemplate className="h-6 w-6 text-app-text/70" aria-hidden />
              </div>
              <p className="truncate px-3 py-2 text-xs font-medium text-app-text">{t.name}</p>
            </Link>
          ))}
        </div>
      </div>
      <TemplateLibrary open={libOpen} onClose={() => setLibOpen(false)} />
    </div>
  )
}
