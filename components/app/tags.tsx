'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Tag as TagIcon } from 'lucide-react'
import { PageShell, EmptyState } from './page-shell'
import { useDB, useHydrated } from '@/lib/store/db'

/** Tags: group and find projects by the tags set when creating them. */
export function Tags() {
  const hydrated = useHydrated()
  const { projects, clients } = useDB()
  const [active, setActive] = useState<string | null>(null)

  const counts = new Map<string, number>()
  for (const p of projects) for (const t of p.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1)
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))

  const clientName = (id?: string) => clients.find((c) => c.id === id)?.name
  const tagged = active ? projects.filter((p) => (p.tags ?? []).includes(active)) : []

  return (
    <PageShell title="Tags" icon={TagIcon} description="Group and find your projects by tag.">
      {!hydrated ? null : tags.length === 0 ? (
        <EmptyState
          icon={TagIcon}
          title="No tags yet"
          text="Add tags when you create a project, and they’ll show up here so you can group and find your work."
          cta={{ href: '/dashboard/projects', label: 'Go to Projects' }}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {tags.map(([t, n]) => {
              const on = active === t
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setActive(on ? null : t)}
                  aria-pressed={on}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition ${
                    on ? 'border-accent bg-accent/10 text-accent' : 'border-app-line text-app-text hover:bg-app-hover'
                  }`}
                >
                  {t}
                  <span className={`rounded px-1.5 text-xs ${on ? 'bg-accent/15 text-accent' : 'bg-app-hover text-app-muted'}`}>{n}</span>
                </button>
              )
            })}
          </div>

          {active && (
            <div className="max-w-2xl overflow-hidden rounded-xl border border-app-line bg-app-card">
              <div className="border-b border-app-line px-5 py-3 text-sm font-medium text-app-text">
                Projects tagged “{active}”
              </div>
              {tagged.map((p) => (
                <Link
                  key={p.id}
                  href={`/dashboard/projects/${p.id}`}
                  className="flex items-center justify-between gap-3 border-b border-app-line px-5 py-3 last:border-0 hover:bg-app-hover/50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-app-text">{p.name}</span>
                    <span className="block truncate text-xs text-app-muted">{clientName(p.clientId) ?? 'No client'}</span>
                  </span>
                  <span className="d-tag shrink-0">{p.status}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </PageShell>
  )
}
