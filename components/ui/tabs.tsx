'use client'

import { useState } from 'react'

/** View tabs for the dark app. Pass `count` only when it comes from real data. */
export function Tabs({ tabs }: { tabs: { label: string; icon?: React.ReactNode; count?: number }[] }) {
  const [active, setActive] = useState(0)
  return (
    <div role="tablist" className="flex gap-6 overflow-x-auto">
      {tabs.map((t, i) => {
        const on = i === active
        return (
          <button
            key={t.label}
            role="tab"
            type="button"
            aria-selected={on}
            onClick={() => setActive(i)}
            className={`flex shrink-0 items-center gap-2 border-b-2 pb-3 text-sm transition ${
              on ? 'border-app-text font-medium text-app-text' : 'border-transparent text-app-muted hover:text-app-text'
            }`}
          >
            {t.icon}
            {t.label}
            {t.count !== undefined && <span className="rounded bg-app-hover px-1.5 text-xs">{t.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

/** Filter chips with colored dots. */
export function Chips({ chips }: { chips: { label: string; dot: string }[] }) {
  const [active, setActive] = useState(0)
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((c, i) => (
        <button
          key={c.label}
          type="button"
          aria-pressed={i === active}
          onClick={() => setActive(i)}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition ${
            i === active
              ? 'border-app-text/60 bg-app-hover text-app-text'
              : 'border-app-line text-app-muted hover:text-app-text'
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${c.dot}`} aria-hidden />
          {c.label}
        </button>
      ))}
    </div>
  )
}
