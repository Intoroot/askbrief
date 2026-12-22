'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { Check, RotateCcw, Trash2, X } from 'lucide-react'

type ToastAction = { label: string; onClick: () => void }
type ToastTone = 'default' | 'danger'
type Toast = { id: number; text: string; tone: ToastTone; duration: number; action?: ToastAction }

let toasts: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Show a short confirmation, e.g. toast('Link copied'). Pass an action for an Undo button. */
export function toast(text: string, options?: { tone?: ToastTone; duration?: number; action?: ToastAction }) {
  const tone = options?.tone ?? 'default'
  toasts = [...toasts, { id: nextId++, text, tone, duration: options?.duration ?? (tone === 'danger' ? 5000 : 2800), action: options?.action }]
  emit()
}

function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

export function Toaster() {
  const list = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => toasts,
    () => toasts,
  )
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-5 right-5 z-[100] flex flex-col items-end gap-2">
      {list.map((t) => (
        <ToastItem key={t.id} t={t} />
      ))}
    </div>
  )
}

function ToastItem({ t }: { t: Toast }) {
  const [left, setLeft] = useState(Math.ceil(t.duration / 1000))
  useEffect(() => {
    const timer = setTimeout(() => dismiss(t.id), t.duration)
    const tick = t.action ? setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000) : undefined
    return () => {
      clearTimeout(timer)
      if (tick) clearInterval(tick)
    }
  }, [t.id, t.duration, t.action])

  const danger = t.tone === 'danger'
  return (
    <div
      className={`toast-in pointer-events-auto flex items-center gap-2.5 rounded-xl border bg-app-raised px-4 py-2.5 text-sm text-app-text shadow-lg shadow-black/10 ${
        danger ? 'border-red-500/30' : 'border-app-line'
      }`}
    >
      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${danger ? 'bg-red-500/15 text-red-500' : 'bg-accent-strong text-white'}`}>
        {danger ? <Trash2 className="h-3 w-3" aria-hidden /> : <Check className="h-3 w-3" aria-hidden />}
      </span>
      <span>{t.text}</span>
      {t.action && (
        <button
          type="button"
          onClick={() => {
            t.action!.onClick()
            dismiss(t.id)
          }}
          className="ml-1 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-sm font-medium text-app-text transition hover:bg-app-hover"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> {t.action.label} {left}s
        </button>
      )}
      <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="ml-1 rounded p-0.5 text-app-muted hover:text-app-text">
        <X className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  )
}
