'use client'

import { useState } from 'react'
import { MoreVertical, Search, UserPlus } from 'lucide-react'
import { inviteMember, removeMember, setMemberRole, setMemberStatus, updateMember, TEAM_ROLES, useTeam, type MemberStatus, type TeamMember, type TeamRole } from '@/lib/store/team'
import { useUser } from './user-context'
import { useDB } from '@/lib/store/db'
import { Modal, fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'

// Kept for the Share modal's role dropdown.
export const ROLE_OPTIONS: readonly { value: TeamRole; label: string; hint: string }[] = [
  { value: 'Admin', label: 'Admin', hint: 'Manage the workspace and its members' },
  { value: 'Member', label: 'Member', hint: 'Create and edit briefs' },
]

export function workspaceInviteLink(name?: string) {
  const slug = (name ?? 'workspace').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'workspace'
  return `intoroot.com/t/${slug}`
}

const timeAgo = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const h = Math.round(mins / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  return d < 30 ? `${d} d ago` : `${Math.round(d / 30)} mo ago`
}

const STATUS_LABEL: Record<MemberStatus, string> = { active: 'Active', invited: 'Invited', inactive: 'Deactivated' }
const statusBadgeClass = (s: MemberStatus) =>
  s === 'active'
    ? 'text-xs font-medium text-accent'
    : s === 'invited'
      ? 'w-fit rounded-md bg-sky-500/15 px-2 py-0.5 text-xs font-medium text-sky-400'
      : 'w-fit rounded-md bg-app-hover px-2 py-0.5 text-xs font-medium text-app-muted'

const COLS = 'grid grid-cols-[minmax(0,1.6fr)_116px_104px_minmax(0,1fr)_32px] items-center gap-3'

function Avatar({ name, photo, className }: { name: string; photo?: string; className: string }) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />
  }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-accent-strong font-semibold uppercase text-white ${className}`}>
      {name.charAt(0) || '?'}
    </span>
  )
}

/** Members table: the owner (you) plus invited members, with role, status and actions. */
export function TeamMembers() {
  const { email } = useUser()
  const { profile } = useDB()
  const { members } = useTeam()
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | TeamRole>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | MemberStatus>('all')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [editId, setEditId] = useState<string | null>(null)

  const youName = profile.name || email.split('@')[0] || 'You'
  const query = q.trim().toLowerCase()
  const filtered = members.filter(
    (m) =>
      (!query || m.name.toLowerCase().includes(query) || m.email.toLowerCase().includes(query)) &&
      (roleFilter === 'all' || m.role === roleFilter) &&
      (statusFilter === 'all' || m.status === statusFilter),
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex w-56 items-center gap-2 rounded-lg border border-app-line bg-app-card px-3 py-1.5 text-sm">
            <Search className="h-4 w-4 text-app-muted" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search members" className="w-full bg-transparent text-app-text outline-none placeholder:text-app-muted" />
          </label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | TeamRole)}
            aria-label="Filter by role"
            className="rounded-lg border border-app-line bg-app-card px-2.5 py-1.5 text-sm text-app-text outline-none"
          >
            <option value="all">All roles</option>
            {TEAM_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | MemberStatus)}
            aria-label="Filter by status"
            className="rounded-lg border border-app-line bg-app-card px-2.5 py-1.5 text-sm text-app-text outline-none"
          >
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="invited">Invited</option>
            <option value="inactive">Deactivated</option>
          </select>
        </div>
        <button type="button" onClick={() => setInviteOpen(true)} className="d-btn-primary">
          <UserPlus className="h-4 w-4" aria-hidden /> Invite member
        </button>
      </div>

      <div className="rounded-xl border border-app-line bg-app-card">
        <div className={`${COLS} border-b border-app-line px-4 py-2.5 text-xs text-app-muted`}>
          <span>Member</span>
          <span>Role</span>
          <span>Status</span>
          <span>Last active</span>
          <span />
        </div>

        {/* Owner (you) */}
        <div className={`${COLS} border-b border-app-line px-4 py-3`}>
          <span className="flex min-w-0 items-center gap-3">
            <Avatar name={youName} photo={profile.photo} className="h-9 w-9 text-sm" />
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-sm font-medium text-app-text">
                <span className="truncate">{youName}</span>
                <span className="rounded bg-app-hover px-1.5 py-px text-[11px] text-app-muted">You</span>
              </span>
              <span className="block truncate text-xs text-app-muted">{email}</span>
            </span>
          </span>
          <span className="w-fit rounded-md border border-app-line px-2 py-0.5 text-xs text-app-text">Owner</span>
          <span className="text-xs font-medium text-accent">Active</span>
          <span className="text-sm text-app-muted">Now</span>
          <span />
        </div>

        {filtered.map((m) => (
          <div key={m.id} className={`${COLS} border-b border-app-line px-4 py-3 last:border-0`}>
            <span className="flex min-w-0 items-center gap-3">
              <Avatar name={m.name} className="h-9 w-9 text-sm" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium capitalize text-app-text">{m.name}</span>
                <span className="block truncate text-xs lowercase text-app-muted">{m.email}</span>
              </span>
            </span>
            <select
              value={m.role}
              onChange={(e) => setMemberRole(m.id, e.target.value as TeamRole)}
              aria-label={`Role for ${m.name}`}
              className="w-fit rounded-md border border-app-line bg-app-card px-2 py-1 text-sm text-app-text outline-none"
            >
              {TEAM_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <span className={statusBadgeClass(m.status)}>{STATUS_LABEL[m.status]}</span>
            <span className="text-sm text-app-muted">{m.status === 'invited' ? 'Invited' : timeAgo(m.createdAt)}</span>
            <div className="relative justify-self-end">
              <button
                type="button"
                onClick={() => setMenuId((id) => (id === m.id ? null : m.id))}
                aria-label={`Actions for ${m.name}`}
                className="rounded-md p-1 text-app-muted transition hover:bg-app-hover hover:text-app-text"
              >
                <MoreVertical className="h-4 w-4" aria-hidden />
              </button>
              {menuId === m.id && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuId(null)} />
                  <div role="menu" className="absolute right-0 top-8 z-20 w-44 rounded-xl border border-app-line bg-app-raised p-1 shadow-xl shadow-black/20">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setEditId(m.id)
                        setMenuId(null)
                      }}
                      className="flex w-full items-center rounded-lg px-2.5 py-2 text-left text-sm text-app-text transition hover:bg-app-hover"
                    >
                      Edit member
                    </button>
                    {m.status !== 'invited' && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMemberStatus(m.id, m.status === 'inactive' ? 'active' : 'inactive')
                          setMenuId(null)
                        }}
                        className="flex w-full items-center rounded-lg px-2.5 py-2 text-left text-sm text-app-text transition hover:bg-app-hover"
                      >
                        {m.status === 'inactive' ? 'Activate' : 'Deactivate'}
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        removeMember(m.id)
                        setMenuId(null)
                        toast('Member removed')
                      }}
                      className="flex w-full items-center rounded-lg px-2.5 py-2 text-left text-sm text-red-500 transition hover:bg-red-500/10"
                    >
                      Remove
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}

        {members.length > 0 && filtered.length === 0 && <p className="px-4 py-8 text-center text-sm text-app-muted">No members match your filters.</p>}
      </div>

      <InviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} />
      <EditMemberModal member={members.find((m) => m.id === editId) ?? null} onClose={() => setEditId(null)} />
    </div>
  )
}

function EditMemberModal({ member, onClose }: { member: TeamMember | null; onClose: () => void }) {
  return (
    <Modal open={!!member} onClose={onClose} title="Edit member">
      {member && <EditMemberForm key={member.id} member={member} onClose={onClose} />}
    </Modal>
  )
}

function EditMemberForm({ member, onClose }: { member: TeamMember; onClose: () => void }) {
  const [name, setName] = useState(member.name)
  const [email, setEmail] = useState(member.email)
  const [role, setRole] = useState<TeamRole>(member.role)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        updateMember(member.id, { name: name.trim() || member.name, email: email.trim() || member.email, role })
        toast('Member updated')
        onClose()
      }}
      className="space-y-4"
    >
      <label className="block text-sm font-medium text-app-text">
        Full name
        <input value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
      </label>
      <label className="block text-sm font-medium text-app-text">
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} />
      </label>
      <label className="block text-sm font-medium text-app-text">
        Role
        <select value={role} onChange={(e) => setRole(e.target.value as TeamRole)} className={fieldClass}>
          {TEAM_ROLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="d-btn py-2">
          Cancel
        </button>
        <button type="submit" className="d-btn-primary py-2">
          Save
        </button>
      </div>
    </form>
  )
}

function InviteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<TeamRole>('Member')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const m = inviteMember(email, role)
    if (m) {
      toast(`Invited ${m.email}`)
      setEmail('')
      onClose()
    } else if (email.trim()) {
      toast('That person is already a member, or the email is invalid')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Invite teammates">
      <p className="-mt-3 mb-5 text-sm text-app-muted">
        Add people to this workspace. Each person gets an email invite that expires in 7 days.
      </p>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="invite-email" className="text-sm font-medium text-app-text">
            Invite by email
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className={`${fieldClass} mt-0 flex-1`}
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as TeamRole)}
              aria-label="Invite role"
              className="shrink-0 rounded-lg border border-app-line bg-app-card px-2.5 text-sm text-app-text outline-none"
            >
              {TEAM_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="d-btn py-2">
            Cancel
          </button>
          <button type="submit" className="d-btn-primary py-2">
            Send invite
          </button>
        </div>
      </form>
    </Modal>
  )
}
