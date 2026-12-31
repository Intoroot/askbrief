'use client'

import { CalendarClock, Copy, ExternalLink } from 'lucide-react'
import { isExpired, setBriefExpiry, useDB } from '@/lib/store/db'
import { Modal, fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { LOCAL_LINK_NOTE, clientLink, linkIsLocalOnly } from '@/lib/public-url'

export function ShareModal({ briefId, open, onClose }: { briefId: string; open: boolean; onClose: () => void }) {
  const { briefs } = useDB()
  const brief = briefs.find((b) => b.id === briefId)
  const url = brief?.token ? clientLink(`/b/${brief.token}`) : ''

  if (!brief) return null
  const expired = isExpired(brief)

  return (
    <Modal open={open} onClose={onClose} title="Share your brief">
      <p className="text-sm text-app-muted">Send this link to your client. They don&apos;t need an account.</p>
      <div className="mt-4 flex gap-2">
        <input readOnly value={url} aria-label="Brief link" className={fieldClass + ' mt-0 font-mono text-xs'} onFocus={(e) => e.target.select()} />
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url)
              toast(linkIsLocalOnly() ? LOCAL_LINK_NOTE : 'Link copied')
            } catch {}
          }}
          className="d-btn-primary shrink-0"
        >
          <Copy className="h-4 w-4" aria-hidden /> Copy
        </button>
      </div>

      <div className="mt-4">
        <a href={url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline">
          <ExternalLink className="h-4 w-4" aria-hidden /> Open as client
        </a>
      </div>

      <div className="mt-6 border-t border-app-line pt-5">
        <label className="flex items-center gap-2 text-sm font-medium">
          <CalendarClock className="h-4 w-4 text-app-muted" aria-hidden /> Close the brief on
        </label>
        <div className="mt-1.5 flex gap-2">
          <input
            type="date"
            value={brief.expiresAt ? brief.expiresAt.slice(0, 10) : ''}
            onChange={(e) => {
              setBriefExpiry(brief.id, e.target.value ? new Date(e.target.value + 'T23:59:59').toISOString() : null)
              toast(e.target.value ? 'Closing date set' : 'Closing date removed')
            }}
            className={fieldClass + ' mt-0'}
          />
          {brief.expiresAt && (
            <button type="button" onClick={() => setBriefExpiry(brief.id, null)} className="d-btn shrink-0">
              Remove
            </button>
          )}
        </div>
        <p className="mt-1.5 text-xs text-app-muted">
          {expired
            ? 'This brief has closed. Clients can still view it but can’t submit. Remove the date to reopen it.'
            : 'Optional. After this date clients can view the brief but can’t submit.'}
        </p>
      </div>
    </Modal>
  )
}
