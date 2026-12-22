'use client'

import { useState } from 'react'
import { CalendarClock, Link2, UserRound } from 'lucide-react'
import { publishBrief, saveProfile, setBriefExpiry, useDB } from '@/lib/store/db'
import { Modal, fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'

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

/** "Publish this brief": set visibility options, then make it live and share the link. */
export function PublishBriefModal({
  briefId,
  open,
  onClose,
  onPublished,
}: {
  briefId: string
  open: boolean
  onClose: () => void
  onPublished: () => void
}) {
  return (
    <Modal open={open} onClose={onClose} title="Publish this brief">
      {open && <PublishForm briefId={briefId} onClose={onClose} onPublished={onPublished} />}
    </Modal>
  )
}

function PublishForm({ briefId, onClose, onPublished }: { briefId: string; onClose: () => void; onPublished: () => void }) {
  const { profile } = useDB()
  const [showProfile, setShowProfile] = useState(profile.visible)
  const [expiryOn, setExpiryOn] = useState(false)
  const [expiry, setExpiry] = useState('')
  const [error, setError] = useState<string | null>(null)

  const today = new Date().toISOString().slice(0, 10)

  const publish = async () => {
    if (expiryOn && !expiry) return setError('Pick an expiry date, or turn the expiry off.')
    const err = await publishBrief(briefId)
    if (err) return setError(err)
    if (showProfile !== profile.visible) await saveProfile({ ...profile, visible: showProfile })
    await setBriefExpiry(briefId, expiryOn && expiry ? `${expiry}T23:59:59` : null)
    toast('Brief published')
    onClose()
    onPublished()
  }

  return (
    <div className="space-y-5">
      <p className="-mt-3 text-sm text-app-muted">Make it live and share the link with your client.</p>

      <div className="rounded-xl border border-app-line bg-app-card p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <Link2 className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-medium text-app-text">Anyone with the link</p>
            <p className="mt-0.5 text-sm text-app-muted">
              Your client opens a secure link and fills it in — no account needed. You can share the link right after publishing.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-1">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-app-muted" aria-hidden />
            <div>
              <p className="text-sm text-app-text">Show my profile on this brief</p>
              <p className="text-xs text-app-muted">Your name, photo and title. Your email is never shown.</p>
            </div>
          </div>
          <Toggle checked={showProfile} onChange={setShowProfile} label="Show my profile on this brief" />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-app-muted" aria-hidden />
            <div>
              <p className="text-sm text-app-text">Set a link expiry</p>
              <p className="text-xs text-app-muted">The link stops accepting answers after this date.</p>
            </div>
          </div>
          <Toggle checked={expiryOn} onChange={setExpiryOn} label="Set a link expiry" />
        </div>
        {expiryOn && (
          <input
            type="date"
            min={today}
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            aria-label="Expiry date"
            className={fieldClass}
          />
        )}
      </div>

      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

      <div className="flex justify-end gap-2 border-t border-app-line pt-4">
        <button type="button" onClick={onClose} className="d-btn py-2">
          Cancel
        </button>
        <button type="button" onClick={publish} className="d-btn-primary py-2">
          Publish now
        </button>
      </div>
    </div>
  )
}
