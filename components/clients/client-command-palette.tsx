'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, MoreVertical, Pencil, Search, Trash2, UserRound } from 'lucide-react'
import { deleteClients, restoreClient, useDB, type Client } from '@/lib/store/db'
import { toast } from '@/components/ui/toast'

function Highlight({ text, q }: { text: string; q: string }) {
  const query = q.trim()
  if (!query) return <>{text}</>
  const i = text.toLowerCase().indexOf(query.toLowerCase())
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-accent/20 text-app-text">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  )
}

const menuItem = 'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-app-text transition hover:bg-app-hover'

/** ⌘K client search: keyboard-navigable results with a per-row View / Edit / Delete menu. */
export function ClientCommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const { clients } = useDB()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [menuId, setMenuId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const results = useMemo(() => {
    const query = q.trim().toLowerCase()
    return clients.filter((c) => !query || c.name.toLowerCase().includes(query) || c.email?.toLowerCase().includes(query))
  }, [clients, q])

  useEffect(() => {
    if (!open) return
    setQ('')
    setActive(0)
    setMenuId(null)
    const id = setTimeout(() => inputRef.current?.focus(), 0)
    return () => clearTimeout(id)
  }, [open])

  useEffect(() => {
    setActive(0)
  }, [q])

  if (!open) return null

  const openClient = (c: Client) => {
    onClose()
    router.push(`/dashboard/clients/${c.id}`)
  }

  const del = (c: Client) => {
    deleteClients([c.id])
    setMenuId(null)
    toast(`${c.name} has been deleted.`, { tone: 'danger', duration: 5000, action: { label: 'Undo', onClick: () => restoreClient(c) } })
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(results.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(0, a - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const c = results[active]
      if (c) openClient(c)
    } else if (e.key === 'Escape') {
      if (menuId) setMenuId(null)
      else onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-black/50 p-4 pt-[12vh]" onMouseDown={onClose}>
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-app-line bg-app-raised shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-2 border-b border-app-line px-4 py-3 text-sm text-app-muted">
          <ArrowLeft className="h-4 w-4" aria-hidden /> All clients
        </div>
        <div className="flex items-center gap-2 border-b border-app-line px-4 py-3">
          <Search className="h-4 w-4 text-app-muted" aria-hidden />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search clients"
            aria-label="Search clients"
            className="flex-1 bg-transparent text-app-text outline-none placeholder:text-app-muted"
          />
          <kbd className="rounded border border-app-line px-1.5 py-0.5 text-xs text-app-muted">⌘K</kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <p className="px-2 py-1.5 text-xs text-app-muted">{q ? `Search results (${results.length})` : `All clients (${results.length})`}</p>
          {results.length === 0 && <p className="px-2 py-6 text-center text-sm text-app-muted">No clients match.</p>}
          {results.map((c, i) => (
            <div
              key={c.id}
              className={`group relative flex items-center gap-3 rounded-lg px-2 py-2 ${i === active ? 'bg-app-hover' : ''}`}
              onMouseEnter={() => setActive(i)}
            >
              <button type="button" onClick={() => openClient(c)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-hover text-xs font-semibold uppercase text-app-text">{c.name.charAt(0)}</span>
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate text-sm font-medium text-app-text">
                    <Highlight text={c.name} q={q} />
                  </span>
                  {c.email && (
                    <span className="truncate text-xs text-app-muted">
                      <Highlight text={c.email} q={q} />
                    </span>
                  )}
                </span>
              </button>
              <div className="relative">
                <button
                  type="button"
                  aria-label={`Actions for ${c.name}`}
                  aria-expanded={menuId === c.id}
                  onClick={() => setMenuId((m) => (m === c.id ? null : c.id))}
                  className="rounded-md p-1 text-app-muted opacity-0 transition hover:bg-app-hover hover:text-app-text group-hover:opacity-100 aria-expanded:opacity-100"
                >
                  <MoreVertical className="h-4 w-4" aria-hidden />
                </button>
                {menuId === c.id && (
                  <div role="menu" className="absolute right-0 top-8 z-10 w-56 rounded-xl border border-app-line bg-app-raised p-1.5 shadow-xl shadow-black/20">
                    <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-hover text-xs font-semibold uppercase text-app-text">{c.name.charAt(0)}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-app-text">{c.name}</p>
                        <p className="truncate text-xs text-app-muted">{c.email ?? 'No email'}</p>
                      </div>
                    </div>
                    <div className="my-1 border-t border-app-line" />
                    <button type="button" role="menuitem" onClick={() => openClient(c)} className={menuItem}>
                      <UserRound className="h-4 w-4 text-app-muted" aria-hidden /> View client
                    </button>
                    <button type="button" role="menuitem" onClick={() => openClient(c)} className={menuItem}>
                      <Pencil className="h-4 w-4 text-app-muted" aria-hidden /> Edit details
                    </button>
                    <button type="button" role="menuitem" onClick={() => del(c)} className={`${menuItem} text-red-500 hover:bg-red-500/10`}>
                      <Trash2 className="h-4 w-4" aria-hidden /> Delete client
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-app-line px-4 py-2.5 text-xs text-app-muted">
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-app-line px-1 py-0.5">↑</kbd>
            <kbd className="rounded border border-app-line px-1 py-0.5">↓</kbd>
            navigate
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-app-line px-1 py-0.5">↵</kbd>
            open
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-app-line px-1 py-0.5">esc</kbd>
            close
          </span>
        </div>
      </div>
    </div>
  )
}
