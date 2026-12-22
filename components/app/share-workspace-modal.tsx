'use client'

import { useState } from 'react'
import { Download, Globe, Info, Link2, X } from 'lucide-react'
import { Modal, fieldClass } from '@/components/ui/modal'
import { RoleSelect } from './role-select'
import { useUser } from './user-context'
import { useLocalWorkspace } from '@/lib/local-workspace'
import { inviteMember, removeMember, saveSharePrefs, setMemberRole, useTeam } from '@/lib/store/team'
import { ROLE_OPTIONS, workspaceInviteLink } from './team-members'
import { toast } from '@/components/ui/toast'

type Tab = 'share' | 'publish' | 'export'

const LINK_OPTIONS = [
  { value: 'view' as const, label: 'Can view', hint: 'Anyone with the link can view' },
  { value: 'edit' as const, label: 'Can edit', hint: 'Anyone with the link can edit' },
]

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-accent-strong' : 'bg-app-hover'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  )
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-strong text-sm font-semibold uppercase text-white">
      {name.charAt(0) || '?'}
    </span>
  )
}

/** "Share this workspace" dialog: direct link, invite collaborators, visibility toggles. */
export function ShareWorkspaceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { email } = useUser()
  const ws = useLocalWorkspace()
  const { members, share } = useTeam()
  const [tab, setTab] = useState<Tab>('share')
  const [invite, setInvite] = useState('')

  const link = workspaceInviteLink(ws?.name)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`https://${link}`)
      toast('Link copied')
    } catch {
      toast('Could not copy the link')
    }
  }

  const submitInvite = (e: React.FormEvent) => {
    e.preventDefault()
    const m = inviteMember(invite)
    if (m) {
      toast(`Invited ${m.email}`)
      setInvite('')
    } else if (invite.trim()) {
      toast('That person is already invited, or the email is invalid')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Share this workspace" wide>
      <p className="-mt-3 mb-5 text-sm text-app-muted">Manage who has access to this workspace.</p>

      <div className="grid grid-cols-3 gap-1 rounded-lg bg-app p-1">
        {([
          ['share', 'Share'],
          ['publish', 'Publish'],
          ['export', 'Export'],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={`rounded-md px-3 py-1.5 text-sm transition ${
              tab === value ? 'bg-app-card font-medium text-app-text shadow-sm ring-1 ring-app-line' : 'text-app-muted hover:text-app-text'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'share' && (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-app-line bg-app-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-app-text">Direct link</p>
                <p className="text-sm text-app-muted">Anyone with the direct link can {share.linkAccess}.</p>
              </div>
              <RoleSelect value={share.linkAccess} options={LINK_OPTIONS} onChange={(v) => saveSharePrefs({ linkAccess: v })} />
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-app-line bg-app-raised px-3 py-2">
              <Link2 className="h-4 w-4 shrink-0 text-app-muted" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-sm text-app-text">{link}</span>
              <button type="button" onClick={copy} className="d-btn py-1.5">
                Copy link
              </button>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-app-muted">
              <Info className="h-3.5 w-3.5" aria-hidden /> How does link sharing work?
            </p>
          </div>

          <div className="rounded-xl border border-app-line bg-app-card p-4">
            <p className="text-sm font-semibold text-app-text">Invite to collaborate</p>
            <p className="text-sm text-app-muted">For easy collaboration with anyone, even without an account.</p>
            <form onSubmit={submitInvite}>
              <input
                type="email"
                value={invite}
                onChange={(e) => setInvite(e.target.value)}
                placeholder="name@email.com"
                aria-label="Invite by email"
                className={fieldClass}
              />
            </form>
            {members.length > 0 && (
              <ul className="mt-3 space-y-2">
                {members.map((m) => (
                  <li key={m.id} className="flex items-center gap-3">
                    <Avatar name={m.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium capitalize text-app-text">{m.name}</span>
                      <span className="block truncate text-xs text-app-muted">{m.email}</span>
                    </span>
                    <RoleSelect value={m.role} options={ROLE_OPTIONS} onChange={(r) => setMemberRole(m.id, r)} />
                    <button
                      type="button"
                      onClick={() => removeMember(m.id)}
                      aria-label={`Remove ${m.email}`}
                      className="rounded-lg p-1.5 text-app-muted transition hover:bg-app-hover hover:text-app-text"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-3 px-1">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-app-text">Show this workspace on my profile</span>
              <Toggle checked={share.showOnProfile} onChange={(v) => saveSharePrefs({ showOnProfile: v })} label="Show this workspace on my profile" />
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-app-text">Allow team members to invite others</span>
              <Toggle checked={share.allowInvites} onChange={(v) => saveSharePrefs({ allowInvites: v })} label="Allow team members to invite others" />
            </div>
          </div>
        </div>
      )}

      {tab === 'publish' && (
        <div className="mt-5 rounded-xl border border-app-line bg-app-card p-8 text-center">
          <Globe className="mx-auto h-6 w-6 text-app-muted" aria-hidden />
          <p className="mt-3 text-sm font-medium text-app-text">Publish to the web</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-app-muted">
            Make a read-only version of this workspace available at a public page. Coming soon.
          </p>
        </div>
      )}

      {tab === 'export' && (
        <div className="mt-5 rounded-xl border border-app-line bg-app-card p-8 text-center">
          <Download className="mx-auto h-6 w-6 text-app-muted" aria-hidden />
          <p className="mt-3 text-sm font-medium text-app-text">Export workspace</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-app-muted">
            Download your briefs, submissions and clients as CSV. Coming soon.
          </p>
        </div>
      )}
    </Modal>
  )
}
