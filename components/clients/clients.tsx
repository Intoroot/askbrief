'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Contact,
  Download,
  FileText,
  FolderKanban,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react'
import {
  CONTACT_METHODS,
  GENDERS,
  addClient,
  deleteClients,
  updateClient,
  useDB,
  useHydrated,
  type Client,
  type ContactMethod,
  type Gender,
} from '@/lib/store/db'
import { Topbar } from '@/components/app/topbar'
import { ConfirmModal, Modal, fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { statusClass, fmtDate } from '@/components/submissions/submissions-list'
import { ClientCommandPalette } from './client-command-palette'

const PAGE_SIZES = [7, 10, 25]

type ClientRow = {
  id: string
  name: string
  email?: string
  phone?: string
  createdAt: string
  subCount: number
  projCount: number
}

function toCsv(rows: ClientRow[]) {
  const esc = (v: string) => {
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
    return `"${safe.replace(/"/g, '""')}"`
  }
  const header = ['Name', 'Email', 'Phone', 'First seen', 'Submissions', 'Projects']
  const lines = rows.map((r) =>
    [r.name, r.email ?? '', r.phone ?? '', fmtDate(r.createdAt), String(r.subCount), String(r.projCount)].map(esc).join(','),
  )
  return [header.map(esc).join(','), ...lines].join('\n')
}

function downloadCsv(name: string, text: string) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

/** Section heading used to group the client form, matching the design. */
function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-wide text-app-muted">{children}</p>
}

const emptyClientForm = {
  name: '',
  company: '',
  dob: '',
  gender: '' as Gender | '',
  email: '',
  phone: '',
  contactMethod: '' as ContactMethod | '',
  notes: '',
}

function AddClientModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [f, setF] = useState(emptyClientForm)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.name.trim()) return setError('Give the client a name.')
    const id = await addClient({
      name: f.name,
      company: f.company,
      dob: f.dob,
      gender: f.gender || undefined,
      email: f.email,
      phone: f.phone,
      contactMethod: f.contactMethod || undefined,
      notes: f.notes,
    })
    if (!id) return
    toast('Client added')
    setF(emptyClientForm)
    setError(null)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Add client" wide>
      <form onSubmit={submit} className="space-y-5">
        {/* Client details */}
        <div className="space-y-4">
          <SectionLabel>Client details</SectionLabel>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-app-text">
              Client Name
              <input autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Jane Cooper" className={fieldClass} />
            </label>
            <label className="block text-sm font-medium text-app-text">
              Company <span className="font-normal text-app-muted">(optional)</span>
              <input value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} placeholder="Bright Lane Co." className={fieldClass} />
            </label>
            <label className="block text-sm font-medium text-app-text">
              Date of Birth <span className="font-normal text-app-muted">(optional)</span>
              <input type="date" value={f.dob} onChange={(e) => setF({ ...f, dob: e.target.value })} className={fieldClass} />
            </label>
            <label className="block text-sm font-medium text-app-text">
              Gender <span className="font-normal text-app-muted">(optional)</span>
              <select value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value as Gender | '' })} className={fieldClass}>
                <option value="">Select…</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Contact information */}
        <div className="space-y-4 border-t border-app-line pt-5">
          <SectionLabel>Contact information</SectionLabel>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-app-text">
              Email Address <span className="font-normal text-app-muted">(optional)</span>
              <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="jane@example.com" className={fieldClass} />
            </label>
            <label className="block text-sm font-medium text-app-text">
              Phone Number <span className="font-normal text-app-muted">(optional)</span>
              <input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+1 555 012 3456" className={fieldClass} />
            </label>
            <label className="block text-sm font-medium text-app-text">
              Preferred contact method <span className="font-normal text-app-muted">(optional)</span>
              <select value={f.contactMethod} onChange={(e) => setF({ ...f, contactMethod: e.target.value as ContactMethod | '' })} className={fieldClass}>
                <option value="">No preference</option>
                {CONTACT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-4 border-t border-app-line pt-5">
          <SectionLabel>Notes</SectionLabel>
          <textarea
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
            rows={3}
            placeholder="Anything useful to remember about this client…"
            className={`${fieldClass} resize-none`}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-app-line pt-4">
          <button type="button" onClick={onClose} className="d-btn py-2">
            Cancel
          </button>
          <button type="submit" className="d-btn-primary py-2">
            Add client
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function ClientsList() {
  const hydrated = useHydrated()
  const { clients, submissions, projects } = useDB()
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [addOpen, setAddOpen] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const enriched = useMemo<ClientRow[]>(
    () =>
      clients.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        createdAt: c.createdAt,
        subCount: submissions.filter((s) => s.clientId === c.id).length,
        projCount: projects.filter((p) => p.clientId === c.id).length,
      })),
    [clients, submissions, projects],
  )

  if (!hydrated) return null

  const now = Date.now()
  const newCount = clients.filter((c) => now - new Date(c.createdAt).getTime() < 30 * 864e5).length
  const stats = [
    { label: 'Total clients', value: clients.length, sub: 'All time' },
    { label: 'New clients', value: newCount, sub: 'Last 30 days' },
    { label: 'Submissions', value: submissions.length, sub: 'All briefs' },
  ]

  const query = q.trim().toLowerCase()
  const filtered = enriched.filter((c) => !query || c.name.toLowerCase().includes(query) || c.email?.toLowerCase().includes(query))
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, totalPages)
  const start = (current - 1) * pageSize
  const pageRows = filtered.slice(start, start + pageSize)
  const pageIds = pageRows.map((c) => c.id)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.includes(id))
  const selectedRows = enriched.filter((c) => selected.includes(c.id))

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const toggleAll = () => setSelected((s) => (allOnPage ? s.filter((id) => !pageIds.includes(id)) : [...new Set([...s, ...pageIds])]))
  const exportCsv = (rows: ClientRow[]) => {
    downloadCsv(`clients-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows))
    toast(`Exported ${rows.length} client${rows.length === 1 ? '' : 's'}`)
  }
  const doDelete = () => {
    deleteClients(selected)
    toast(`Deleted ${selected.length} client${selected.length === 1 ? '' : 's'}`)
    setSelected([])
    setConfirmDel(false)
  }

  if (clients.length === 0)
    return (
      <>
        <div className="flex justify-end">
          <button type="button" onClick={() => setAddOpen(true)} className="d-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> Add client
          </button>
        </div>
        <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-app-line px-6 py-14 text-center">
          <Contact className="h-6 w-6 text-app-muted" aria-hidden />
          <p className="mt-3 font-medium text-app-text">Clients appear when submissions arrive</p>
          <p className="mt-1 max-w-sm text-sm text-app-muted">Each client who completes a brief, or that you add here, is listed in this table.</p>
        </div>
        <AddClientModal open={addOpen} onClose={() => setAddOpen(false)} />
      </>
    )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-app-muted">{clients.length} clients</p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => exportCsv(enriched)} className="d-btn">
            <Download className="h-4 w-4" aria-hidden /> Export CSV
          </button>
          <button type="button" onClick={() => setAddOpen(true)} className="d-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> Add client
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-app-line bg-app-card p-4">
            <p className="text-sm text-app-muted">{s.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-app-text">{s.value}</p>
            <p className="mt-0.5 text-xs text-app-muted">{s.sub}</p>
          </div>
        ))}
      </div>

      <label className="flex w-full max-w-sm items-center gap-2 rounded-lg border border-app-line bg-app-raised px-3 py-1.5 text-sm">
        <Search className="h-4 w-4 text-app-muted" aria-hidden />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
          placeholder="Search by name or email"
          aria-label="Search clients"
          className="w-full bg-transparent text-app-text outline-none placeholder:text-app-muted"
        />
      </label>

      <div className="overflow-hidden rounded-xl border border-app-line bg-app-card">
        <div className="grid grid-cols-[28px_minmax(0,1.6fr)_110px_110px_90px_24px] items-center gap-3 border-b border-app-line px-4 py-2.5 text-xs text-app-muted">
          <input type="checkbox" checked={allOnPage} onChange={toggleAll} aria-label="Select all on this page" className="h-4 w-4 accent-[var(--color-accent-strong)]" />
          <span>Client</span>
          <span className="hidden sm:block">First seen</span>
          <span className="hidden sm:block">Submissions</span>
          <span className="hidden sm:block">Projects</span>
          <span />
        </div>
        {pageRows.length === 0 && <p className="px-5 py-10 text-center text-sm text-app-muted">No clients match.</p>}
        {pageRows.map((c) => {
          const checked = selected.includes(c.id)
          return (
            <div
              key={c.id}
              className={`grid grid-cols-[28px_minmax(0,1.6fr)_110px_110px_90px_24px] items-center gap-3 border-b border-app-line px-4 py-3 last:border-0 ${
                checked ? 'bg-accent/5' : 'hover:bg-app-hover/50'
              }`}
            >
              <input type="checkbox" checked={checked} onChange={() => toggle(c.id)} aria-label={`Select ${c.name}`} className="h-4 w-4 accent-[var(--color-accent-strong)]" />
              <Link href={`/dashboard/clients/${c.id}`} className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-hover text-xs font-semibold uppercase text-app-text">{c.name.charAt(0)}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-app-text">{c.name}</span>
                  <span className="block truncate text-xs text-app-muted">{c.email ?? 'No email'}</span>
                </span>
              </Link>
              <span className="hidden text-sm text-app-muted sm:block">{fmtDate(c.createdAt)}</span>
              <span className="hidden text-sm text-app-text sm:block">{c.subCount}</span>
              <span className="hidden text-sm text-app-text sm:block">{c.projCount}</span>
              <Link href={`/dashboard/clients/${c.id}`} aria-label={`Open ${c.name}`} className="text-app-muted hover:text-app-text">
                <ChevronRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          )
        })}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-app-muted">
          <div className="flex items-center gap-2">
            <span>Rows per page</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setPage(1)
              }}
              aria-label="Rows per page"
              className="rounded-md border border-app-line bg-app-raised px-2 py-1 text-app-text outline-none"
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <span>
              Page {current} of {totalPages}
            </span>
            <div className="flex gap-1">
              <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label="Previous page" className="rounded-md border border-app-line p-1.5 text-app-text transition hover:enabled:bg-app-hover disabled:opacity-40">
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>
              <button type="button" disabled={current >= totalPages} onClick={() => setPage(current + 1)} aria-label="Next page" className="rounded-md border border-app-line p-1.5 text-app-text transition hover:enabled:bg-app-hover disabled:opacity-40">
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-app-line bg-app-raised px-2 py-1.5 shadow-xl shadow-black/30">
          <span className="px-2 text-sm text-app-text">{selected.length} selected</span>
          <span className="mx-1 h-5 w-px bg-app-line" />
          <button type="button" onClick={() => exportCsv(selectedRows)} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-app-text transition hover:bg-app-hover">
            <Download className="h-4 w-4" aria-hidden /> Export
          </button>
          <button type="button" onClick={() => setConfirmDel(true)} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-red-500 transition hover:bg-red-500/10">
            <Trash2 className="h-4 w-4" aria-hidden /> Delete
          </button>
          <button type="button" onClick={() => setSelected([])} aria-label="Clear selection" className="rounded-lg p-1.5 text-app-muted transition hover:bg-app-hover hover:text-app-text">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}

      <AddClientModal open={addOpen} onClose={() => setAddOpen(false)} />
      <ConfirmModal
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        onConfirm={doDelete}
        title="Delete clients"
        text={`Delete ${selected.length} client${selected.length === 1 ? '' : 's'}? This can't be undone.`}
        confirmLabel="Delete"
        danger
      />
      <ClientCommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}

export function ClientDetail() {
  const { id } = useParams<{ id: string }>()
  const hydrated = useHydrated()
  const { clients, submissions, projects } = useDB()
  const [editing, setEditing] = useState(false)
  const c = clients.find((x) => x.id === id)
  if (!hydrated) return null
  if (!c)
    return (
      <div className="p-10 text-center">
        <p className="font-medium text-app-text">This client doesn&apos;t exist</p>
        <Link href="/dashboard/clients" className="d-btn mt-4">Back to Clients</Link>
      </div>
    )
  const subs = submissions.filter((s) => s.clientId === c.id)
  const projs = projects.filter((p) => p.clientId === c.id)
  const days = Math.max(0, Math.floor((Date.now() - new Date(c.createdAt).getTime()) / 864e5))

  const stats = [
    { label: 'Submissions', value: subs.length, caption: 'All briefs' },
    { label: 'Projects', value: projs.length, caption: 'Linked' },
    { label: 'Client for', value: days === 0 ? 'Today' : `${days}d`, caption: `Since ${fmtDate(c.createdAt)}` },
  ]

  const chips = [
    c.email && { icon: Mail, text: c.email, href: `mailto:${c.email}` },
    c.phone && { icon: Phone, text: c.phone, href: undefined },
    c.contactMethod && { icon: MessageSquare, text: `Prefers ${c.contactMethod}`, href: undefined },
  ].filter(Boolean) as { icon: typeof Mail; text: string; href?: string }[]

  return (
    <div className="flex min-h-full flex-col">
      <Topbar crumb="Clients" />

      {/* Header */}
      <div className="flex items-start gap-4 px-6 pt-6">
        <Link href="/dashboard/clients" aria-label="Back to clients" className="mt-1 rounded-lg p-1.5 text-app-muted hover:bg-app-hover hover:text-app-text">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent-strong text-xl font-semibold uppercase text-white">{c.name.charAt(0)}</span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-medium tracking-tight text-app-text">{c.name}</h1>
          <p className="text-sm text-app-muted">{c.company ? `${c.company} · ` : ''}Client since {fmtDate(c.createdAt)}</p>
          {chips.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {chips.map((ch, i) => {
                const Icon = ch.icon
                const inner = (
                  <>
                    <Icon className="h-3.5 w-3.5 text-app-muted" aria-hidden /> {ch.text}
                  </>
                )
                return ch.href ? (
                  <a key={i} href={ch.href} className="inline-flex items-center gap-1.5 rounded-lg border border-app-line bg-app-card px-2.5 py-1 text-xs text-app-text transition hover:bg-app-hover">
                    {inner}
                  </a>
                ) : (
                  <span key={i} className="inline-flex items-center gap-1.5 rounded-lg border border-app-line bg-app-card px-2.5 py-1 text-xs text-app-text">
                    {inner}
                  </span>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 px-6 pt-6 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-app-line bg-app-card p-4">
            <p className="text-sm text-app-muted">{s.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-app-text">{s.value}</p>
            <p className="mt-0.5 text-xs text-app-muted">{s.caption}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-xl border border-app-line bg-app-card">
            <div className="flex items-center justify-between border-b border-app-line px-5 py-3">
              <h2 className="flex items-center gap-2 font-medium text-app-text">
                <FileText className="h-4 w-4 text-app-muted" aria-hidden /> Submissions
              </h2>
              <span className="rounded-md bg-app-hover px-2 py-0.5 text-xs text-app-muted">{subs.length}</span>
            </div>
            {subs.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-app-muted">No submissions from this client yet.</p>
            ) : (
              subs.map((s) => (
                <Link key={s.id} href={`/dashboard/submissions/${s.id}`} className="flex items-center justify-between gap-3 border-b border-app-line px-5 py-3 last:border-0 hover:bg-app-hover/50">
                  <span className="min-w-0 truncate text-sm text-app-text">{s.briefTitle}</span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="hidden text-xs text-app-muted sm:block">{fmtDate(s.submittedAt)}</span>
                    <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${statusClass[s.status]}`}>{s.status}</span>
                  </span>
                </Link>
              ))
            )}
          </section>
          <section className="overflow-hidden rounded-xl border border-app-line bg-app-card">
            <div className="flex items-center justify-between border-b border-app-line px-5 py-3">
              <h2 className="flex items-center gap-2 font-medium text-app-text">
                <FolderKanban className="h-4 w-4 text-app-muted" aria-hidden /> Projects
              </h2>
              <span className="rounded-md bg-app-hover px-2 py-0.5 text-xs text-app-muted">{projs.length}</span>
            </div>
            {projs.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-app-muted">No projects with this client yet.</p>
            ) : (
              projs.map((p) => (
                <Link key={p.id} href={`/dashboard/projects/${p.id}`} className="flex items-center justify-between gap-3 border-b border-app-line px-5 py-3 last:border-0 hover:bg-app-hover/50">
                  <span className="min-w-0 truncate text-sm text-app-text">{p.name}</span>
                  <span className="d-tag shrink-0">{p.status}</span>
                </Link>
              ))
            )}
          </section>
        </div>

        {editing ? (
          <ClientEdit key={c.id} client={c} onDone={() => setEditing(false)} />
        ) : (
          <ContactView client={c} onEdit={() => setEditing(true)} />
        )}
      </div>
    </div>
  )
}

const fmtDob = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** Read-only details card, with an Edit button that flips the sidebar to the form. */
function ContactView({ client, onEdit }: { client: Client; onEdit: () => void }) {
  const rows: { icon: typeof Mail; label: string; value?: string; href?: string }[] = [
    { icon: Mail, label: 'Email', value: client.email, href: client.email ? `mailto:${client.email}` : undefined },
    { icon: Phone, label: 'Phone', value: client.phone },
    { icon: Building2, label: 'Company', value: client.company },
    { icon: CalendarDays, label: 'Date of birth', value: client.dob ? fmtDob(client.dob) : undefined },
    { icon: User, label: 'Gender', value: client.gender },
    { icon: MessageSquare, label: 'Preferred contact', value: client.contactMethod },
  ]
  return (
    <section className="h-fit rounded-xl border border-app-line bg-app-card p-5">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-medium text-app-text">Details</h2>
        <button type="button" onClick={onEdit} className="d-btn px-2.5 py-1.5 text-xs">
          <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
        </button>
      </div>
      <dl className="divide-y divide-app-line">
        {rows.map((r) => {
          const Icon = r.icon
          return (
            <div key={r.label} className="flex items-start gap-3 py-2.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-app-hover text-app-muted">
                <Icon className="h-3.5 w-3.5" aria-hidden />
              </span>
              <div className="min-w-0">
                <dt className="text-xs text-app-muted">{r.label}</dt>
                <dd className="truncate text-sm text-app-text">
                  {r.value ? r.href ? <a href={r.href} className="hover:text-accent">{r.value}</a> : r.value : <span className="text-app-muted">—</span>}
                </dd>
              </div>
            </div>
          )
        })}
      </dl>
      {client.notes && (
        <div className="mt-3 border-t border-app-line pt-3">
          <p className="mb-1 text-xs text-app-muted">Notes</p>
          <p className="whitespace-pre-wrap text-sm text-app-text">{client.notes}</p>
        </div>
      )}
    </section>
  )
}

function ClientEdit({ client, onDone }: { client: Client; onDone: () => void }) {
  const [f, setF] = useState({
    name: client.name,
    company: client.company ?? '',
    email: client.email ?? '',
    phone: client.phone ?? '',
    dob: client.dob ?? '',
    gender: (client.gender ?? '') as Gender | '',
    contactMethod: (client.contactMethod ?? '') as ContactMethod | '',
    notes: client.notes ?? '',
  })
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!f.name.trim()) return
        updateClient(client.id, {
          name: f.name.trim(),
          company: f.company.trim() || undefined,
          email: f.email.trim() || undefined,
          phone: f.phone.trim() || undefined,
          dob: f.dob || undefined,
          gender: f.gender || undefined,
          contactMethod: f.contactMethod || undefined,
          notes: f.notes.trim() || undefined,
        })
        toast('Client saved')
        onDone()
      }}
      className="h-fit space-y-4 rounded-xl border border-app-line bg-app-card p-5"
    >
      <h2 className="font-medium text-app-text">Edit details</h2>
      <label className="block text-sm text-app-muted">Name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required className={fieldClass} /></label>
      <label className="block text-sm text-app-muted">Company<input value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} className={fieldClass} /></label>
      <label className="block text-sm text-app-muted">Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={fieldClass} /></label>
      <label className="block text-sm text-app-muted">Phone<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className={fieldClass} /></label>
      <label className="block text-sm text-app-muted">Date of Birth<input type="date" value={f.dob} onChange={(e) => setF({ ...f, dob: e.target.value })} className={fieldClass} /></label>
      <label className="block text-sm text-app-muted">
        Gender
        <select value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value as Gender | '' })} className={fieldClass}>
          <option value="">Select…</option>
          {GENDERS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm text-app-muted">
        Preferred contact method
        <select value={f.contactMethod} onChange={(e) => setF({ ...f, contactMethod: e.target.value as ContactMethod | '' })} className={fieldClass}>
          <option value="">No preference</option>
          {CONTACT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm text-app-muted">Notes<textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} rows={3} className={`${fieldClass} resize-none`} /></label>
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onDone} className="d-btn py-2">Cancel</button>
        <button type="submit" className="d-btn-primary py-2">Save</button>
      </div>
    </form>
  )
}
