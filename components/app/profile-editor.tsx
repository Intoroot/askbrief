'use client'

import { useState } from 'react'
import { Camera, Plus, X } from 'lucide-react'
import { saveProfile, useDB, useHydrated, type Profile } from '@/lib/store/db'
import { fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { useUser } from './user-context'

const PRESET_LINKS = ['LinkedIn', 'Behance', 'Dribbble', 'Instagram', 'GitHub', 'Website']
const MAX_PHOTO = 512 * 1024

export function ProfileEditor() {
  const hydrated = useHydrated()
  const { profile } = useDB()
  if (!hydrated) return null
  return <Editor key={JSON.stringify(profile)} initial={profile} />
}

function Editor({ initial }: { initial: Profile }) {
  const { email } = useUser()
  const [p, setP] = useState<Profile>(initial)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const dirty = JSON.stringify(p) !== JSON.stringify(initial)
  const initials = (p.name || email).split(/[\s@]/).map((x) => x[0]).join('').slice(0, 2).toUpperCase()

  const setLink = (i: number, patch: Partial<Profile['links'][number]>) =>
    setP({ ...p, links: p.links.map((l, j) => (j === i ? { ...l, ...patch } : l)) })

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const bad = p.links.find((l) => l.url && !/^https?:\/\//i.test(l.url))
    if (bad) return setError(`Start the ${bad.label || 'link'} address with https://`)
    setError(null)
    saveProfile({ ...p, links: p.links.filter((l) => l.url.trim()) })
    toast('Profile saved')
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <form onSubmit={save} className="space-y-5">
        <div className="flex items-center gap-4">
          <label className="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-app-line bg-app-card text-app-muted hover:border-accent">
            {p.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.photo} alt="Profile photo" className="h-full w-full object-cover" />
            ) : (
              <Camera className="h-5 w-5" aria-hidden />
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              aria-label="Upload photo"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (!f) return
                if (f.size > MAX_PHOTO) return setPhotoError('Use an image under 512 KB.')
                setPhotoError(null)
                const r = new FileReader()
                r.onload = () => setP((x) => ({ ...x, photo: r.result as string }))
                r.readAsDataURL(f)
              }}
            />
          </label>
          <div className="text-sm">
            <p className="text-app-text">Photo <span className="text-app-muted">(optional)</span></p>
            {p.photo ? (
              <button type="button" onClick={() => setP({ ...p, photo: undefined })} className="text-app-muted hover:text-red-500">Remove photo</button>
            ) : (
              <p className="text-app-muted">PNG, JPG or WEBP, under 512 KB.</p>
            )}
            {photoError && <p className="text-red-500">{photoError}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-app-text">
            Name
            <input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} placeholder="askbrief" className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-app-text">
            Professional title
            <input value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} placeholder="Brand designer" className={fieldClass} />
          </label>
        </div>
        <label className="block text-sm font-medium text-app-text">
          Bio
          <textarea value={p.bio} onChange={(e) => setP({ ...p, bio: e.target.value })} rows={3} maxLength={300} placeholder="I help small businesses look as good as their work." className={fieldClass + ' resize-none'} />
          <span className="mt-1 block text-right text-xs font-normal text-app-muted">{p.bio.length}/300</span>
        </label>

        <div>
          <p className="text-sm font-medium text-app-text">Links</p>
          <div className="mt-1.5 space-y-2">
            {p.links.map((l, i) => (
              <div key={i} className="flex gap-2">
                <input value={l.label} onChange={(e) => setLink(i, { label: e.target.value })} aria-label="Link label" className={fieldClass + ' mt-0 w-36'} />
                <input value={l.url} onChange={(e) => setLink(i, { url: e.target.value })} placeholder="https://" aria-label={`${l.label} address`} className={fieldClass + ' mt-0'} />
                <button type="button" aria-label={`Remove ${l.label}`} onClick={() => setP({ ...p, links: p.links.filter((_, j) => j !== i) })} className="rounded-lg p-2 text-app-muted hover:bg-app-hover hover:text-app-text">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRESET_LINKS.filter((x) => !p.links.some((l) => l.label === x)).map((x) => (
              <button key={x} type="button" onClick={() => setP({ ...p, links: [...p.links, { label: x, url: '' }] })} className="inline-flex items-center gap-1 rounded-lg border border-app-line px-2.5 py-1 text-xs text-app-muted hover:border-accent hover:text-accent">
                <Plus className="h-3 w-3" aria-hidden /> {x}
              </button>
            ))}
            <button type="button" onClick={() => setP({ ...p, links: [...p.links, { label: 'Link', url: '' }] })} className="inline-flex items-center gap-1 rounded-lg border border-app-line px-2.5 py-1 text-xs text-app-muted hover:border-accent hover:text-accent">
              <Plus className="h-3 w-3" aria-hidden /> Custom
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-app-line bg-app-card px-4 py-3">
          <div>
            <p className="text-sm font-medium text-app-text">Show my profile on briefs</p>
            <p className="text-xs text-app-muted">Your email is never shown to clients.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={p.visible}
            aria-label="Show my profile on briefs"
            onClick={() => setP({ ...p, visible: !p.visible })}
            className={`relative h-5 w-9 shrink-0 rounded-full transition ${p.visible ? 'bg-accent-strong' : 'bg-app-line'}`}
          >
            <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${p.visible ? 'left-[18px]' : 'left-0.5'}`} />
          </button>
        </div>

        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={!dirty} className="d-btn-primary py-2">Save profile</button>
          {dirty && <button type="button" onClick={() => setP(initial)} className="text-sm text-app-muted hover:text-app-text">Discard changes</button>}
        </div>
      </form>

      {/* Live preview of what clients see */}
      <div>
        <p className="mb-2 text-sm text-app-muted">What clients see</p>
        <div className="rounded-2xl border border-app-line bg-white p-6 text-gray-900">
          {p.visible ? (
            <>
              <div className="flex items-center gap-3">
                {p.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.photo} alt="" className="h-12 w-12 rounded-full object-cover" />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-800 text-sm font-semibold text-white">{initials}</span>
                )}
                <div>
                  <p className="font-medium">{p.name || 'Your name'}</p>
                  <p className="text-sm text-gray-500">{p.title || 'Your professional title'}</p>
                </div>
              </div>
              {p.bio && <p className="mt-4 text-sm leading-relaxed text-gray-600">{p.bio}</p>}
              {p.links.some((l) => l.url) && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {p.links.filter((l) => l.url).map((l) => (
                    <span key={l.label + l.url} className="rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-700">{l.label}</span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-500">Your profile is hidden. Clients only see your workspace name and logo.</p>
          )}
          <div className="mt-5 border-t border-gray-100 pt-4">
            <p className="text-lg font-semibold">Logo design brief</p>
            <p className="text-sm text-gray-500">Tell me about your business…</p>
          </div>
        </div>
      </div>
    </div>
  )
}
