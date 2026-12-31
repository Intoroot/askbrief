'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Archive,
  ArchiveRestore,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Link2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { TEMPLATES } from '@/lib/briefs/templates'
import {
  archiveBriefs,
  deleteBrief,
  deleteBriefs,
  duplicateBrief,
  isExpired,
  unarchiveBrief,
  unpublishBriefs,
  useDB,
  useHydrated,
  type Brief,
} from '@/lib/store/db'
import { ConfirmModal } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { LOCAL_LINK_NOTE, clientLink, linkIsLocalOnly } from '@/lib/public-url'

type Tab = 'Published' | 'Draft' | 'Archived'

const tabOf = (b: Brief): Tab => (b.status === 'archived' ? 'Archived' : b.status === 'published' ? 'Published' : 'Draft')
const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function BriefsList() {
  const router = useRouter()
  const hydrated = useHydrated()
  const { briefs, submissions } = useDB()
  const [tab, setTab] = useState<Tab>('Published')
  const [template, setTemplate] = useState<string>('all')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [bulkDelete, setBulkDelete] = useState(false)
  const [bulkUnpublish, setBulkUnpublish] = useState(false)
  const [unpublishId, setUnpublishId] = useState<string | null>(null)

  const counts = { Published: 0, Draft: 0, Archived: 0 }
  for (const b of briefs) counts[tabOf(b)]++

  const rows = briefs.filter(
    (b) =>
      tabOf(b) === tab &&
      (template === 'all' || b.templateSlug === template) &&
      b.title.toLowerCase().includes(q.trim().toLowerCase()),
  )
  const subCount = (id: string) => submissions.filter((s) => s.briefId === id).length
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const copyLink = async (b: Brief) => {
    if (!b.token) return
    try {
      await navigator.clipboard.writeText(clientLink(`/b/${b.token}`))
      toast(linkIsLocalOnly() ? LOCAL_LINK_NOTE : 'Link copied')
    } catch {}
  }

  if (!hydrated) return null

  return (
    <div>
      {/* Tabs with real counts */}
      <div role="tablist" className="flex gap-6 border-b border-app-line">
        {(['Published', 'Draft', 'Archived'] as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => {
              setTab(t)
              setSelected([])
            }}
            className={`-mb-px flex items-center gap-2 border-b-2 pb-3 text-sm ${
              tab === t ? 'border-app-text font-medium text-app-text' : 'border-transparent text-app-muted hover:text-app-text'
            }`}
          >
            {t}
            <span className="rounded bg-app-hover px-1.5 text-xs">{counts[t]}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <TemplateFilter value={template} onChange={setTemplate} />
        <label className="flex w-60 items-center gap-2 rounded-lg border border-app-line bg-app-raised px-3 py-1.5 text-sm">
          <Search className="h-4 w-4 text-app-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search briefs" aria-label="Search briefs" className="w-full bg-transparent text-app-text outline-none placeholder:text-app-muted" />
        </label>
      </div>

      {selected.length > 0 && tab !== 'Archived' && (
        <div className="mt-4 flex items-center justify-between rounded-lg border border-app-line bg-app-raised px-4 py-2 text-sm">
          <span className="text-app-text">{selected.length} selected</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setSelected([])} className="d-btn">Clear</button>
            <button
              type="button"
              onClick={() => setBulkDelete(true)}
              className="d-btn border-red-500/40 text-red-500 hover:bg-red-500/10"
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Delete
            </button>
            {tab === 'Published' ? (
              <button type="button" onClick={() => setBulkUnpublish(true)} className="d-btn-primary">
                <EyeOff className="h-4 w-4" aria-hidden /> Unpublish
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  archiveBriefs(selected)
                  toast(selected.length === 1 ? 'Brief archived' : `${selected.length} briefs archived`)
                  setSelected([])
                }}
                className="d-btn-primary"
              >
                <Archive className="h-4 w-4" aria-hidden /> Archive
              </button>
            )}
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-app-line px-6 py-14 text-center">
          <FileText className="h-6 w-6 text-app-muted" aria-hidden />
          <p className="mt-3 font-medium text-app-text">
            {briefs.length === 0 ? 'Create Your First Brief' : q || template !== 'all' ? 'No briefs match' : `No ${tab.toLowerCase()} briefs`}
          </p>
          <p className="mt-1 max-w-sm text-sm text-app-muted">
            {briefs.length === 0
              ? 'Start from a template, customize the questions, and publish a secure link for your client.'
              : tab === 'Published'
                ? 'Publish a draft to get a link you can send to clients.'
                : 'Try another filter or search.'}
          </p>
          {briefs.length === 0 && (
            <Link href="/dashboard/briefs/new" className="d-btn-primary mt-5">
              <Plus className="h-4 w-4" aria-hidden /> Create Brief
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-4 overflow-visible rounded-xl border border-app-line bg-app-card">
          <div className="hidden grid-cols-[28px_minmax(0,2fr)_1fr_110px_100px_90px_40px] gap-3 border-b border-app-line px-4 py-2.5 text-xs text-app-muted md:grid">
            <span />
            <span>Brief</span>
            <span>Template</span>
            <span>Updated</span>
            <span>Status</span>
            <span>Answers</span>
            <span />
          </div>
          {rows.map((b) => {
            const expired = isExpired(b)
            const status = b.status === 'archived' ? 'Archived' : b.status === 'published' ? (expired ? 'Expired' : 'Live') : 'Draft'
            return (
              <div key={b.id} className="grid grid-cols-[28px_minmax(0,1fr)_40px] items-center gap-3 border-b border-app-line px-4 py-3 last:border-0 hover:bg-app-hover/50 md:grid-cols-[28px_minmax(0,2fr)_1fr_110px_100px_90px_40px]">
                <input
                  type="checkbox"
                  checked={selected.includes(b.id)}
                  onChange={() => toggle(b.id)}
                  aria-label={`Select ${b.title}`}
                  disabled={tab === 'Archived'}
                  className="h-4 w-4 accent-[var(--color-accent-strong)]"
                />
                <Link href={`/dashboard/briefs/${b.id}`} className="min-w-0">
                  <span className="block truncate text-sm font-medium text-app-text hover:underline">{b.title || 'Untitled brief'}</span>
                  <span className="block text-xs text-app-muted">{b.questions.length} questions</span>
                </Link>
                <span className="hidden truncate text-sm text-app-muted md:block">
                  {TEMPLATES.find((t) => t.slug === b.templateSlug)?.name.replace(' Brief', '') ?? 'Custom'}
                </span>
                <span className="hidden text-sm text-app-muted md:block">{fmt(b.updatedAt)}</span>
                <span className="hidden md:block">
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                      status === 'Live'
                        ? 'bg-accent/15 text-accent'
                        : status === 'Expired'
                          ? 'bg-amber-500/15 text-amber-600'
                          : 'bg-app-hover text-app-muted'
                    }`}
                  >
                    {status}
                  </span>
                </span>
                <span className="hidden text-sm text-app-text md:block">{subCount(b.id)}</span>
                <RowMenu
                  items={[
                    { label: 'Edit', icon: Pencil, onClick: () => router.push(`/dashboard/briefs/${b.id}`) },
                    ...(b.token && b.status === 'published'
                      ? [
                          { label: 'Copy link', icon: Link2, onClick: () => copyLink(b) },
                          { label: 'Preview', icon: Eye, onClick: () => window.open(`/b/${b.token}`, '_blank') },
                        ]
                      : []),
                    {
                      label: 'Duplicate',
                      icon: Copy,
                      onClick: () => {
                        duplicateBrief(b.id)
                        setTab('Draft')
                        toast('Brief duplicated as a draft')
                      },
                    },
                    b.status === 'archived'
                      ? { label: 'Restore', icon: ArchiveRestore, onClick: () => { unarchiveBrief(b.id); toast('Brief restored') } }
                      : b.status === 'published'
                        ? { label: 'Unpublish', icon: EyeOff, onClick: () => setUnpublishId(b.id) }
                        : { label: 'Archive', icon: Archive, onClick: () => { archiveBriefs([b.id]); toast('Brief archived') } },
                    { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleteId(b.id) },
                  ]}
                />
              </div>
            )
          })}
        </div>
      )}

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) deleteBrief(deleteId)
          toast('Brief deleted')
        }}
        title="Delete this brief?"
        text="Its link stops working. Submissions you already received stay in Submissions. This can't be undone."
        confirmLabel="Delete brief"
        danger
      />

      <ConfirmModal
        open={bulkDelete}
        onClose={() => setBulkDelete(false)}
        onConfirm={() => {
          const n = selected.length
          deleteBriefs(selected)
          toast(n === 1 ? 'Brief deleted' : `${n} briefs deleted`)
          setSelected([])
        }}
        title={selected.length === 1 ? 'Delete this brief?' : `Delete ${selected.length} briefs?`}
        text="Their links stop working. Submissions you already received stay in Submissions. This can't be undone."
        confirmLabel={selected.length === 1 ? 'Delete brief' : `Delete ${selected.length} briefs`}
        danger
      />

      <ConfirmModal
        open={bulkUnpublish}
        onClose={() => setBulkUnpublish(false)}
        onConfirm={() => {
          const n = selected.length
          unpublishBriefs(selected)
          toast(n === 1 ? 'Brief unpublished — moved to Archived' : `${n} briefs unpublished — moved to Archived`)
          setSelected([])
        }}
        title={selected.length === 1 ? 'Unpublish this brief?' : `Unpublish ${selected.length} briefs?`}
        text="The public link stops working right away and the brief moves to Archived, where you can restore or delete it later. Submissions you already received stay in Submissions."
        confirmLabel={selected.length === 1 ? 'Unpublish brief' : `Unpublish ${selected.length} briefs`}
      />

      <ConfirmModal
        open={!!unpublishId}
        onClose={() => setUnpublishId(null)}
        onConfirm={() => {
          if (unpublishId) {
            unpublishBriefs([unpublishId])
            toast('Brief unpublished — moved to Archived')
          }
        }}
        title="Unpublish this brief?"
        text="The public link stops working right away and the brief moves to Archived, where you can restore or delete it later. Submissions you already received stay in Submissions."
        confirmLabel="Unpublish brief"
      />
    </div>
  )
}

const COLLAPSED = 4 // "All templates" + 3 templates

/** Template filter chips, collapsed to a few with a "…" button that reveals the rest. */
function TemplateFilter({ value, onChange }: { value: string; onChange: (slug: string) => void }) {
  const [showAll, setShowAll] = useState(false)
  const chips = [{ slug: 'all', name: 'All templates' }, ...TEMPLATES.map((t) => ({ slug: t.slug, name: t.name.replace(' Brief', '') }))]

  let visible = showAll ? chips : chips.slice(0, COLLAPSED)
  // keep the active filter visible even when collapsed
  if (!showAll && value !== 'all' && !visible.some((c) => c.slug === value)) {
    const sel = chips.find((c) => c.slug === value)
    if (sel) visible = [...visible, sel]
  }
  const hiddenCount = chips.length - COLLAPSED

  return (
    <div className="flex flex-wrap items-center gap-2">
      {visible.map((t) => (
        <button
          key={t.slug}
          type="button"
          aria-pressed={value === t.slug}
          onClick={() => onChange(t.slug)}
          className={`rounded-lg border px-3 py-1.5 text-sm transition ${
            value === t.slug ? 'border-app-text/60 bg-app-hover text-app-text' : 'border-app-line text-app-muted hover:text-app-text'
          }`}
        >
          {t.name}
        </button>
      ))}
      {chips.length > COLLAPSED &&
        (showAll ? (
          <button
            type="button"
            onClick={() => setShowAll(false)}
            className="rounded-lg border border-app-line px-3 py-1.5 text-sm text-app-muted transition hover:text-app-text"
          >
            Show less
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            aria-label={`Show ${hiddenCount} more templates`}
            title={`Show ${hiddenCount} more`}
            className="flex items-center gap-1 rounded-lg border border-app-line px-3 py-1.5 text-sm text-app-muted transition hover:border-app-text/60 hover:text-app-text"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden /> {hiddenCount}
          </button>
        ))}
    </div>
  )
}

type MenuItem = { label: string; icon: typeof Pencil; onClick: () => void; danger?: boolean }

export function RowMenu({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <div ref={ref} className="relative justify-self-end">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Actions"
        className="rounded-lg p-1.5 text-app-muted hover:bg-app-hover hover:text-app-text"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-9 z-30 w-44 rounded-xl border border-app-line bg-app-raised p-1 shadow-xl shadow-black/10">
          {items.map(({ label, icon: Icon, onClick, danger }) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onClick()
              }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-app-hover ${danger ? 'text-red-500' : 'text-app-text'}`}
            >
              <Icon className="h-4 w-4 opacity-70" aria-hidden /> {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
