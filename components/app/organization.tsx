'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Building2, MoreVertical, Plus, ScrollText, Users, type LucideIcon } from 'lucide-react'
import { EmptyState } from './page-shell'
import { useDB } from '@/lib/store/db'
import {
  SERVICE_TYPES,
  deleteWorkspace,
  serviceTypesOf,
  switchWorkspace,
  updateWorkspace,
  useLocalWorkspace,
  useWorkspaces,
  type LocalWorkspace,
  type ServiceType,
} from '@/lib/local-workspace'
import { TeamMembers } from './team-members'
import { ConfirmModal, Modal, fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'

type SectionId = 'workspaces'

const NAV: { id: SectionId; label: string; icon: LucideIcon }[] = [
  { id: 'workspaces', label: 'Workspaces', icon: Building2 },
]

const timeAgo = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const h = Math.round(mins / 60)
  if (h < 24) return `${h} h ago`
  return `${Math.round(h / 24)} d ago`
}

function PaneHeading({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-semibold tracking-tight text-app-text">{title}</h2>
      <p className="mt-1 text-sm text-app-muted">{text}</p>
    </div>
  )
}

function WorkspaceIcon({ ws, className }: { ws: LocalWorkspace; className: string }) {
  if (ws.logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={ws.logo} alt="" className={`shrink-0 rounded-md object-cover ${className}`} />
  }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-md bg-accent-strong font-semibold uppercase text-white ${className}`}>
      {ws.name.charAt(0)}
    </span>
  )
}

export function Organization() {
  const [active, setActive] = useState<SectionId>('workspaces')
  const workspaces = useWorkspaces()
  const current = useLocalWorkspace()

  return (
    <div className="grid gap-8 md:grid-cols-[224px_minmax(0,1fr)]">
      <nav aria-label="Organization sections" className="flex flex-col gap-0.5">
        {NAV.map((it) => {
          const Icon = it.icon
          const on = active === it.id
          return (
            <button
              key={it.id}
              type="button"
              onClick={() => setActive(it.id)}
              aria-current={on ? 'page' : undefined}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition ${
                on ? 'bg-app-hover font-medium text-app-text' : 'text-app-muted hover:bg-app-hover hover:text-app-text'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden /> {it.label}
            </button>
          )
        })}
      </nav>

      <div className="min-w-0">
        {active === 'workspaces' && (
          <div>
            <PaneHeading title="Workspaces" text="Switch between your workspaces, or create a new one." />
            <WorkspacesPanel workspaces={workspaces} currentId={current?.id} />
          </div>
        )}
      </div>
    </div>
  )
}

function WorkspacesPanel({ workspaces, currentId }: { workspaces: LocalWorkspace[]; currentId?: string }) {
  const [menuId, setMenuId] = useState<string | null>(null)
  const [renameWs, setRenameWs] = useState<LocalWorkspace | null>(null)
  const [deleteWs, setDeleteWs] = useState<LocalWorkspace | null>(null)
  const canDelete = workspaces.length > 1

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-app-muted">
          {workspaces.length} workspace{workspaces.length === 1 ? '' : 's'}
        </p>
        <Link href="/onboarding" className="d-btn-primary">
          <Plus className="h-4 w-4" aria-hidden /> Create workspace
        </Link>
      </div>

      <ul className="divide-y divide-app-line rounded-xl border border-app-line bg-app-card">
        {workspaces.map((w) => (
          <li key={w.id} className="flex items-center gap-3 px-4 py-3">
            <WorkspaceIcon ws={w} className="h-9 w-9 text-sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-app-text">{w.name}</p>
              <p className="truncate text-xs text-app-muted">{serviceTypesOf(w).join(' · ') || w.serviceType} · Free plan</p>
            </div>
            {w.id === currentId && <span className="rounded-md bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">Current</span>}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuId((id) => (id === w.id ? null : w.id))}
                aria-label={`Actions for ${w.name}`}
                className="rounded-md p-1 text-app-muted transition hover:bg-app-hover hover:text-app-text"
              >
                <MoreVertical className="h-4 w-4" aria-hidden />
              </button>
              {menuId === w.id && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuId(null)} />
                  <div role="menu" className="absolute right-0 top-8 z-20 w-44 rounded-xl border border-app-line bg-app-raised p-1 shadow-xl shadow-black/20">
                    {w.id !== currentId && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          switchWorkspace(w.id)
                          setMenuId(null)
                          toast(`Switched to ${w.name}`)
                        }}
                        className="flex w-full items-center rounded-lg px-2.5 py-2 text-left text-sm text-app-text transition hover:bg-app-hover"
                      >
                        Switch to this workspace
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRenameWs(w)
                        setMenuId(null)
                      }}
                      className="flex w-full items-center rounded-lg px-2.5 py-2 text-left text-sm text-app-text transition hover:bg-app-hover"
                    >
                      Edit workspace
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setDeleteWs(w)
                          setMenuId(null)
                        }}
                        className="flex w-full items-center rounded-lg px-2.5 py-2 text-left text-sm text-red-500 transition hover:bg-red-500/10"
                      >
                        Delete workspace
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs text-app-muted">Each workspace keeps its own briefs, submissions, projects and clients.</p>

      <RenameModal ws={renameWs} onClose={() => setRenameWs(null)} />
      <ConfirmModal
        open={!!deleteWs}
        onClose={() => setDeleteWs(null)}
        onConfirm={() => {
          if (deleteWs) {
            deleteWorkspace(deleteWs.id)
            toast(`Deleted ${deleteWs.name}`)
          }
        }}
        title="Delete workspace"
        text={`Delete “${deleteWs?.name}” and everything in it (briefs, submissions, projects, clients)? This can't be undone.`}
        confirmLabel="Delete workspace"
        danger
      />
    </div>
  )
}

function RenameModal({ ws, onClose }: { ws: LocalWorkspace | null; onClose: () => void }) {
  return (
    <Modal open={!!ws} onClose={onClose} title="Edit workspace">
      {ws && <EditForm key={ws.id} ws={ws} onClose={onClose} />}
    </Modal>
  )
}

function EditForm({ ws, onClose }: { ws: LocalWorkspace; onClose: () => void }) {
  const [name, setName] = useState(ws.name)
  const [services, setServices] = useState<ServiceType[]>(serviceTypesOf(ws))
  const toggle = (s: ServiceType) => setServices((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const clean = name.trim()
        if (!clean || services.length === 0) return
        updateWorkspace(ws.id, { name: clean, serviceType: services[0], serviceTypes: services })
        toast('Workspace updated')
        onClose()
      }}
      className="space-y-5"
    >
      <label className="block text-sm font-medium text-app-text">
        Workspace name
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
      </label>

      <div>
        <p className="text-sm font-medium text-app-text">Services you offer</p>
        <p className="mt-1 text-xs text-app-muted">We put these template categories first. You can still use any template.</p>
        <div role="group" aria-label="Services" className="mt-3 flex flex-wrap gap-2">
          {SERVICE_TYPES.map((s) => {
            const on = services.includes(s)
            return (
              <button
                key={s}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(s)}
                className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                  on ? 'border-accent bg-accent/10 text-accent' : 'border-app-line text-app-muted hover:text-app-text'
                }`}
              >
                {s}
              </button>
            )
          })}
        </div>
        {services.length === 0 && <p className="mt-2 text-xs text-red-500">Pick at least one service.</p>}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="d-btn py-2">
          Cancel
        </button>
        <button type="submit" disabled={!name.trim() || services.length === 0} className="d-btn-primary py-2 disabled:opacity-50">
          Save
        </button>
      </div>
    </form>
  )
}

function AuditPanel({ activity }: { activity: { id: string; text: string; createdAt: string }[] }) {
  if (activity.length === 0) {
    return (
      <EmptyState
        icon={ScrollText}
        title="No audit entries yet"
        text="Actions in this workspace — created, published, accepted, moved — show up here with when they happened."
      />
    )
  }
  return (
    <ul className="divide-y divide-app-line rounded-xl border border-app-line bg-app-card">
      {activity.map((a) => (
        <li key={a.id} className="flex items-center gap-3 px-4 py-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <ScrollText className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <span className="min-w-0 flex-1 text-sm text-app-text">{a.text}</span>
          <span className="shrink-0 text-xs text-app-muted">{timeAgo(a.createdAt)}</span>
        </li>
      ))}
    </ul>
  )
}
