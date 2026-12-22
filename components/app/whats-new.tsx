'use client'

import { useEffect, useState } from 'react'
import { Megaphone } from 'lucide-react'
import { Modal } from '@/components/ui/modal'

type Update = { date: string; title: string; text: string }

// Newest first. The first entry's date drives the "unseen" dot.
const UPDATES: Update[] = [
  { date: '2 Dec 2026', title: 'Find clients with ⌘K', text: 'Press ⌘K on the Clients page to search and jump to anyone instantly.' },
  { date: '2 Dec 2026', title: 'Share your workspace', text: 'Share a direct link or invite collaborators from the Share button in the top bar.' },
  { date: '2 Dec 2026', title: 'Team & Activity', text: 'Invite teammates with roles and see your workspace history, together in one place.' },
  { date: '2 Dec 2026', title: 'Pinned projects', text: 'Pin the projects you care about to keep them at the top of your Overview.' },
  { date: '2 Dec 2026', title: 'Dark mode everywhere', text: 'askbrief is now dark by default for a calmer, easier-on-the-eyes workspace.' },
]

const SEEN_KEY = 'intoroot:whatsnew-seen'
const LATEST = UPDATES[0]?.date ?? ''

/** Sidebar "What's New" entry: a dot when there are unseen updates, opening a changelog. */
export function WhatsNewButton({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  const [open, setOpen] = useState(false)
  const [unseen, setUnseen] = useState(false)

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only preference
      setUnseen(window.localStorage.getItem(SEEN_KEY) !== LATEST)
    } catch {
      /* storage blocked: no dot */
    }
  }, [])

  const openPanel = () => {
    setOpen(true)
    setUnseen(false)
    try {
      window.localStorage.setItem(SEEN_KEY, LATEST)
    } catch {
      /* ignore */
    }
  }

  return (
    <>
      {collapsed ? (
        <button
          type="button"
          onClick={openPanel}
          title="What's New"
          aria-label="What's New"
          className="relative mx-auto flex size-9 items-center justify-center rounded-lg text-app-muted transition hover:bg-app-hover hover:text-app-text"
        >
          <Megaphone className="h-[18px] w-[18px]" aria-hidden />
          {unseen && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-accent" aria-hidden />}
        </button>
      ) : (
        <button
          type="button"
          onClick={openPanel}
          className="group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-app-muted transition hover:bg-app-hover hover:text-app-text"
        >
          <Megaphone className="h-[18px] w-[18px]" aria-hidden />
          <span className="flex-1 text-left">What&apos;s New</span>
          {unseen && <span className="h-2 w-2 rounded-full bg-accent" aria-label="New updates" />}
        </button>
      )}

      <Modal
        open={open}
        onClose={() => {
          setOpen(false)
          onNavigate?.()
        }}
        title="What's New"
      >
        <p className="-mt-3 mb-5 text-sm text-app-muted">The latest improvements to askbrief.</p>
        <ol className="relative space-y-6 border-l border-app-line pl-5">
          {UPDATES.map((u, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-[26px] top-1 flex h-3 w-3 items-center justify-center">
                <span className={`h-2.5 w-2.5 rounded-full ${i === 0 ? 'bg-accent-strong' : 'bg-app-line'}`} />
              </span>
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-app-text">{u.title}</p>
                {i === 0 && <span className="rounded bg-accent/15 px-1.5 py-px text-[11px] font-medium text-accent">New</span>}
              </div>
              <p className="mt-0.5 text-xs text-app-muted">{u.date}</p>
              <p className="mt-1.5 text-sm text-app-muted">{u.text}</p>
            </li>
          ))}
        </ol>
      </Modal>
    </>
  )
}
