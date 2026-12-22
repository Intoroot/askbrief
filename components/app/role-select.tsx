'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

type Option<T extends string> = { value: T; label: string; hint?: string }

/** Small listbox-style dropdown used for link access and member roles. */
export function RoleSelect<T extends string>({
  value,
  options,
  onChange,
  align = 'right',
  className = '',
}: {
  value: T
  options: readonly Option<T>[]
  onChange: (value: T) => void
  align?: 'left' | 'right'
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const current = options.find((o) => o.value === value)

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-app-text transition hover:bg-app-hover ${className}`}
      >
        {current?.label ?? value}
        <ChevronDown className="h-4 w-4 text-app-muted" aria-hidden />
      </button>
      {open && (
        <div
          role="listbox"
          className={`absolute z-50 mt-1 w-52 rounded-xl border border-app-line bg-app-raised p-1 shadow-xl shadow-black/20 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="option"
              aria-selected={o.value === value}
              onClick={() => {
                onChange(o.value)
                setOpen(false)
              }}
              className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-app-hover"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                {o.value === value && <Check className="h-4 w-4 text-accent" aria-hidden />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-app-text">{o.label}</span>
                {o.hint && <span className="block text-xs text-app-muted">{o.hint}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
