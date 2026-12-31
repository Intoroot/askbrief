'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  Camera,
  Laptop,
  Lock,
  LogOut,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { changePassword as changePasswordAction, changeEmail as changeEmailAction, signOutEverywhere as signOutEverywhereAction } from '@/app/actions/auth'
import {
  loadSampleData,
  resetLocalData,
  saveEmailPrefs,
  saveProfile,
  useDB,
  useHydrated,
  type EmailPrefs,
} from '@/lib/store/db'
import { SERVICE_TYPES, saveWorkspace, useLocalWorkspace, type LocalWorkspace } from '@/lib/local-workspace'
import { ConfirmModal, Modal, fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { parsePublicUrl, savePublicUrl, usePublicUrl } from '@/lib/public-url'
import { useUser } from './user-context'
import { TeamMembers } from './team-members'

type SectionId = 'profile' | 'security' | 'danger'

// Self-hosted single-user tool: only the essentials (name, email, password, photo).
const NAV: { group?: string; items: { id: SectionId; label: string; icon: LucideIcon }[] }[] = [
  {
    items: [
      { id: 'profile', label: 'Profile', icon: UserRound },
      { id: 'security', label: 'Password & security', icon: Lock },
    ],
  },
]

export function Settings() {
  const [active, setActive] = useState<SectionId>('profile')
  const hydrated = useHydrated()
  const { local } = useUser()
  return (
    <div className="grid gap-8 md:grid-cols-[224px_minmax(0,1fr)]">
      <nav aria-label="Settings sections" className="flex flex-col gap-0.5">
        {NAV.map((g, gi) => (
          <div key={gi}>
            {g.group && <p className="px-3 pb-1 pt-4 text-[11px] font-medium uppercase tracking-wider text-app-muted/70">{g.group}</p>}
            {g.items.filter((it) => !(local && it.id === 'security')).map((it) => {
              const Icon = it.icon
              const on = active === it.id
              const danger = it.id === 'danger'
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setActive(it.id)}
                  aria-current={on ? 'page' : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition ${
                    on
                      ? danger
                        ? 'bg-red-500/10 font-medium text-red-500'
                        : 'bg-app-hover font-medium text-app-text'
                      : `hover:bg-app-hover ${danger ? 'text-red-500/80 hover:text-red-500' : 'text-app-muted hover:text-app-text'}`
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden /> {it.label}
                </button>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="max-w-2xl">
        {active === 'profile' && hydrated && <ProfileSettings />}
        {active === 'profile' && hydrated && local && <PublicAddress />}
        {active === 'security' && !local && <SecuritySettings />}
      </div>
    </div>
  )
}

function PaneHeading({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-semibold tracking-tight text-app-text">{title}</h2>
      <p className="mt-1 text-sm text-app-muted">{text}</p>
    </div>
  )
}

const Section = ({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) => (
  <section className="rounded-xl border border-app-line bg-app-card p-6">
    <h2 className="font-medium text-app-text">{title}</h2>
    {text && <p className="mt-1 text-sm text-app-muted">{text}</p>}
    <div className="mt-5">{children}</div>
  </section>
)

// ---------- Public address (local mode) ----------

function PublicAddress() {
  const saved = usePublicUrl()
  const [value, setValue] = useState(saved)
  const [error, setError] = useState('')
  return (
    <div className="mt-8">
      <Section title="Public address" text="The address of your tunnel. Brief and review links you copy will use it, so clients can open them.">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const url = value.trim() ? parsePublicUrl(value) : ''
            if (url === null) return setError('Enter an address like https://briefs.yourdomain.com.')
            setError('')
            setValue(url)
            savePublicUrl(url)
            toast(url ? 'Public address saved' : 'Public address removed')
          }}
        >
          <label htmlFor="public-url" className="block text-sm font-medium text-app-text">Address</label>
          <div className="flex items-end gap-2">
            <input
              id="public-url"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="https://random-name.trycloudflare.com"
              aria-describedby={error ? 'public-url-error' : undefined}
              className={fieldClass}
            />
            <button type="submit" className="d-btn-primary shrink-0 py-2">Save</button>
          </div>
          {error && <p id="public-url-error" role="alert" className="mt-2 text-sm text-red-500">{error}</p>}
        </form>
        <p className="mt-4 text-xs text-app-muted">
          Through this address, people can only open links you send. Your dashboard stays on this computer. A temporary tunnel gets a new address each time, so save it again.
        </p>
      </Section>
    </div>
  )
}

// ---------- Profile ----------

function ProfileSettings() {
  const { profile } = useDB()
  const { email, local } = useUser()
  const [f, setF] = useState({ name: profile.name, phone: profile.phone ?? '', photo: profile.photo })
  const changed = f.name !== profile.name || f.phone !== (profile.phone ?? '') || f.photo !== profile.photo
  const initial = (profile.name || (local ? 'You' : email)).charAt(0).toUpperCase() || 'S'
  return (
    <div>
      <PaneHeading title="Your profile" text="Manage your personal details." />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          saveProfile({ ...profile, name: f.name.trim(), phone: f.phone.trim() || undefined, photo: f.photo })
          toast('Profile saved')
        }}
        className="space-y-6"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent-strong text-xl font-semibold uppercase text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.photo ? <img src={f.photo} alt="" className="h-full w-full object-cover" /> : initial}
          </div>
          <div>
            <p className="text-sm font-medium text-app-text">Profile photo</p>
            <p className="text-xs text-app-muted">Min 400x400px, PNG or JPEG</p>
            <div className="mt-2 flex items-center gap-3">
              <label className="d-btn cursor-pointer py-1.5">
                Upload
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    if (file.size > 512 * 1024) return toast('Use an image under 512 KB')
                    const r = new FileReader()
                    r.onload = () => setF((x) => ({ ...x, photo: r.result as string }))
                    r.readAsDataURL(file)
                  }}
                />
              </label>
              {f.photo && (
                <button type="button" onClick={() => setF((x) => ({ ...x, photo: undefined }))} className="text-sm text-app-muted hover:text-red-500">
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <label className="block text-sm font-medium text-app-text">
          Full name
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={fieldClass} />
        </label>

        {!local && (
          <div>
            <label className="block text-sm font-medium text-app-text">
              Email address
              <input value={email} readOnly aria-readonly className={`${fieldClass} cursor-not-allowed text-app-muted`} />
            </label>
            <p className="mt-1 text-xs text-app-muted">Change your email in Password &amp; security.</p>
          </div>
        )}

        <label className="block text-sm font-medium text-app-text">
          Mobile number
          <input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+1 555 000 0000" className={fieldClass} />
        </label>

        <button type="submit" disabled={!changed} className="d-btn-primary py-2">
          Save changes
        </button>
      </form>
    </div>
  )
}

// ---------- Preferences ----------

function PreferencesSettings() {
  return (
    <div>
      <PaneHeading title="Preferences" text="How askbrief looks and behaves." />
      <Section title="Appearance">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-app-text">Theme</p>
            <p className="text-xs text-app-muted">askbrief uses a dark theme across the whole app.</p>
          </div>
          <span className="rounded-md border border-app-line px-2.5 py-1 text-sm text-app-text">Dark</span>
        </div>
      </Section>
    </div>
  )
}

// ---------- Workspace ----------

function WorkspaceSettings() {
  const ws = useLocalWorkspace()
  if (!ws)
    return (
      <Section title="Workspace" text="You haven't set up a workspace yet.">
        <Link href="/onboarding" className="d-btn-primary py-2">Set up workspace</Link>
      </Section>
    )
  return <WorkspaceForm key={ws.createdAt} ws={ws} />
}

function WorkspaceForm({ ws }: { ws: LocalWorkspace }) {
  const [f, setF] = useState(ws)
  const [err, setErr] = useState<string | null>(null)
  return (
    <Section title="Workspace" text="Shown to clients on every brief you send.">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!f.name.trim()) return setErr('Give your workspace a name.')
          setErr(null)
          saveWorkspace({ ...f, name: f.name.trim() })
          toast('Workspace saved')
        }}
        className="space-y-4"
      >
        <div className="flex items-center gap-4">
          <label className="flex h-14 w-14 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-app-line text-app-muted hover:border-accent">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.logo ? <img src={f.logo} alt="Workspace logo" className="h-full w-full object-cover" /> : <Camera className="h-5 w-5" aria-hidden />}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              aria-label="Upload logo"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (!file) return
                if (file.size > 512 * 1024) return setErr('Use a logo under 512 KB.')
                const r = new FileReader()
                r.onload = () => setF((x) => ({ ...x, logo: r.result as string }))
                r.readAsDataURL(file)
              }}
            />
          </label>
          {f.logo && <button type="button" onClick={() => setF({ ...f, logo: undefined })} className="text-sm text-app-muted hover:text-red-500">Remove logo</button>}
        </div>
        <label className="block text-sm font-medium text-app-text">Name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={fieldClass} /></label>
        <label className="block text-sm font-medium text-app-text">
          Service type
          <select value={f.serviceType} onChange={(e) => setF({ ...f, serviceType: e.target.value as LocalWorkspace['serviceType'] })} className={fieldClass}>
            {SERVICE_TYPES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium text-app-text">
          Description <span className="font-normal text-app-muted">(optional)</span>
          <textarea value={f.description ?? ''} onChange={(e) => setF({ ...f, description: e.target.value })} rows={3} className={fieldClass + ' resize-none'} />
        </label>
        {err && <p role="alert" className="text-sm text-red-500">{err}</p>}
        <button type="submit" disabled={JSON.stringify(f) === JSON.stringify(ws)} className="d-btn-primary py-2">Save changes</button>
      </form>
    </Section>
  )
}

// ---------- Security (via Postgres auth) ----------

function SecuritySettings() {
  const { email } = useUser()
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [em, setEm] = useState({ password: '', email: '' })
  const [emMsg, setEmMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmAll, setConfirmAll] = useState(false)

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (pw.next.length < 8) return setPwMsg({ ok: false, text: 'Use at least 8 characters.' })
    if (pw.next !== pw.confirm) return setPwMsg({ ok: false, text: 'The new passwords don’t match.' })
    setBusy('pw')
    const fd = new FormData()
    fd.set('current', pw.current)
    fd.set('next', pw.next)
    const res = await changePasswordAction(fd)
    setBusy(null)
    if (res.error) return setPwMsg({ ok: false, text: res.error })
    setPw({ current: '', next: '', confirm: '' })
    setPwMsg({ ok: true, text: 'Password changed.' })
  }

  const changeEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('em')
    const fd = new FormData()
    fd.set('password', em.password)
    fd.set('email', em.email)
    const res = await changeEmailAction(fd)
    setBusy(null)
    if (res.error) return setEmMsg({ ok: false, text: res.error })
    setEm({ password: '', email: '' })
    setEmMsg({ ok: true, text: 'Email updated. Reload to see it reflected everywhere.' })
  }

  const signOutEverywhere = () => {
    signOutEverywhereAction()
  }

  return (
    <div className="space-y-6">
      <Section title="Password" text="You'll need your current password.">
        <form onSubmit={changePassword} className="space-y-4">
          <label className="block text-sm font-medium text-app-text">Current password<input type="password" autoComplete="current-password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className={fieldClass} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-app-text">New password<input type="password" autoComplete="new-password" required minLength={8} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className={fieldClass} /></label>
            <label className="block text-sm font-medium text-app-text">Confirm new password<input type="password" autoComplete="new-password" required value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className={fieldClass} /></label>
          </div>
          {pwMsg && <p role="status" className={`text-sm ${pwMsg.ok ? 'text-accent' : 'text-red-500'}`}>{pwMsg.text}</p>}
          <button type="submit" disabled={busy === 'pw'} className="d-btn-primary py-2">{busy === 'pw' ? 'Saving…' : 'Change password'}</button>
        </form>
      </Section>

      <Section title="Email" text={`Currently ${email}. We'll send a confirmation link to the new address.`}>
        <form onSubmit={changeEmail} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-app-text">New email<input type="email" required value={em.email} onChange={(e) => setEm({ ...em, email: e.target.value })} placeholder="name@company.com" className={fieldClass} /></label>
            <label className="block text-sm font-medium text-app-text">Password<input type="password" autoComplete="current-password" required value={em.password} onChange={(e) => setEm({ ...em, password: e.target.value })} className={fieldClass} /></label>
          </div>
          {emMsg && <p role="status" className={`text-sm ${emMsg.ok ? 'text-accent' : 'text-red-500'}`}>{emMsg.text}</p>}
          <button type="submit" disabled={busy === 'em'} className="d-btn-primary py-2">{busy === 'em' ? 'Sending…' : 'Change email'}</button>
        </form>
      </Section>

      <Section title="Sessions" text="Where you're signed in.">
        <div className="flex items-center gap-3 rounded-lg border border-app-line px-4 py-3">
          <Laptop className="h-5 w-5 text-app-muted" aria-hidden />
          <span className="flex-1 text-sm text-app-text">This device</span>
          <span className="rounded-md bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">Current</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <form action="/logout" method="post" className="inline">
            <button type="submit" className="d-btn py-2"><LogOut className="h-4 w-4" aria-hidden /> Sign out of this device</button>
          </form>
          <button type="button" onClick={() => setConfirmAll(true)} className="d-btn py-2 text-red-500">Sign out of all devices</button>
        </div>
      </Section>

      <Section title="Privacy and data">
        <p className="text-sm text-app-muted">
          Read how your data is handled in the Privacy Policy and Data Retention Policy. Account deletion with a 30-day recovery period arrives with the database.
        </p>
      </Section>

      <ConfirmModal
        open={confirmAll}
        onClose={() => setConfirmAll(false)}
        onConfirm={signOutEverywhere}
        title="Sign out of all devices?"
        text="You'll be signed out here and everywhere else, and need to log in again."
        confirmLabel="Sign out everywhere"
        danger
      />
    </div>
  )
}

// ---------- Notifications ----------

function NotificationSettings() {
  const { emailPrefs } = useDB()
  const items: { key: keyof EmailPrefs; label: string; text: string }[] = [
    { key: 'submissions', label: 'New submissions', text: 'When a client submits one of your briefs.' },
    { key: 'projects', label: 'Projects', text: 'Status changes and approaching deadlines.' },
    { key: 'team', label: 'Team', text: 'Invitations and member changes.' },
  ]
  return (
    <Section title="Email notifications" text="In-app notifications stay on. Security emails are always sent.">
      <ul className="divide-y divide-app-line">
        {items.map((i) => (
          <li key={i.key} className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm text-app-text">{i.label}</p>
              <p className="text-xs text-app-muted">{i.text}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={emailPrefs[i.key]}
              aria-label={i.label}
              onClick={() => {
                saveEmailPrefs({ ...emailPrefs, [i.key]: !emailPrefs[i.key] })
                toast('Preference saved')
              }}
              className={`relative h-5 w-9 shrink-0 rounded-full transition ${emailPrefs[i.key] ? 'bg-accent-strong' : 'bg-app-line'}`}
            >
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${emailPrefs[i.key] ? 'left-[18px]' : 'left-0.5'}`} />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-app-muted">Emails start sending once email delivery is set up.</p>
    </Section>
  )
}

// ---------- Data (UI phase helpers) ----------

function DataSettings() {
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetPassword, setResetPassword] = useState('')
  const [resetError, setResetError] = useState('')
  const [resetting, setResetting] = useState(false)

  async function handleReset() {
    setResetError('')
    setResetting(true)
    try {
      const res = await resetLocalData(resetPassword)
      if (res && typeof res === 'object' && 'error' in res && (res as { error?: string }).error) {
        setResetError((res as { error: string }).error)
        return
      }
      setConfirmReset(false)
      setResetPassword('')
      toast('All data deleted')
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Section title="Sample data" text="Adds a published sample brief, a client and a submission so you can try every screen.">
        <button type="button" onClick={() => { loadSampleData(); toast('Sample data added') }} className="d-btn py-2">Add sample data</button>
      </Section>
      <Section title="Reset workspace data" text="Permanently deletes every brief, submission, client, project, notification and profile in this workspace. Your account stays.">
        <button type="button" onClick={() => setConfirmReset(true)} className="d-btn py-2 text-red-500">Delete all data</button>
      </Section>
      <Modal open={confirmReset} onClose={() => { setConfirmReset(false); setResetPassword(''); setResetError('') }} title="Delete all data?">
        <p className="text-sm leading-relaxed text-app-muted">This removes every brief, submission, client, project, notification and your profile. Your account and workspace stay. This can&#39;t be undone.</p>
        <label className="mt-4 block text-sm font-medium">Enter your password to confirm</label>
        <input type="password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} className={fieldClass + ' mt-1'} placeholder="Current password" autoComplete="current-password" />
        {resetError && <p className="mt-1 text-sm text-red-500">{resetError}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => { setConfirmReset(false); setResetPassword(''); setResetError('') }} className="d-btn py-2">Cancel</button>
          <button type="button" onClick={handleReset} disabled={resetting || !resetPassword} className="inline-flex items-center rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
            {resetting ? 'Deleting…' : 'Delete everything'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
