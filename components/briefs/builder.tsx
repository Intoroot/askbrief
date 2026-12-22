'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  Eye,
  GripVertical,
  Lock,
  PencilLine,
  Plus,
  Share2,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { QUESTION_TYPES, hasOptions, newId, typeLabel, type BriefContent, type Question, type QuestionType } from '@/lib/briefs/types'
import { isExpired, saveBrief, useDB, type Brief } from '@/lib/store/db'
import { BriefForm } from './brief-form'
import { ShareModal } from './share-modal'
import { PublishBriefModal } from './publish-modal'

export function Builder({ stored }: { stored: Brief }) {
  const initial: BriefContent = { title: stored.title, description: stored.description, questions: stored.questions, tags: stored.tags ?? [] }
  const [brief, setBrief] = useState<BriefContent>(initial)
  const [selectedId, setSelectedId] = useState<string | null>(initial.questions[0]?.id ?? null)
  const [mode, setMode] = useState<'edit' | 'preview'>('edit')
  const [shareOpen, setShareOpen] = useState(false)
  const [publishOpen, setPublishOpen] = useState(false)
  const [saved, setSaved] = useState(true)
  const dragId = useRef<string | null>(null)
  const { profile, briefs } = useDB()
  const live = stored.status === 'published'

  // Tags already used on other briefs, suggested while typing so labels stay consistent.
  const knownTags = Array.from(
    new Set(briefs.filter((b) => b.id !== stored.id).flatMap((b) => b.tags ?? [])),
  ).sort((a, b) => a.localeCompare(b))

  // Autosave shortly after each change.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setSaved(false)
    const t = setTimeout(() => {
      saveBrief(stored.id, brief)
      setSaved(true)
    }, 500)
    return () => clearTimeout(t)
  }, [brief, stored.id])


  const selected = brief.questions.find((q) => q.id === selectedId) ?? null

  const updateQuestion = (id: string, patch: Partial<Question>) =>
    setBrief((b) => ({ ...b, questions: b.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) }))

  const changeType = (id: string, type: QuestionType) =>
    setBrief((b) => ({
      ...b,
      questions: b.questions.map((q) =>
        q.id !== id
          ? q
          : { ...q, type, options: hasOptions(type) ? (q.options?.length ? q.options : ['Option 1', 'Option 2']) : undefined },
      ),
    }))

  const addQuestion = () => {
    const q: Question = { id: newId(), type: 'short_text', label: '', required: false }
    setBrief((b) => ({ ...b, questions: [...b.questions, q] }))
    setSelectedId(q.id)
  }

  const duplicate = (id: string) => {
    const copy = { ...brief.questions.find((q) => q.id === id)!, id: newId() }
    setBrief((b) => {
      const i = b.questions.findIndex((q) => q.id === id)
      const qs = [...b.questions]
      qs.splice(i + 1, 0, copy)
      return { ...b, questions: qs }
    })
    setSelectedId(copy.id)
  }

  const remove = (id: string) => {
    setBrief((b) => {
      const i = b.questions.findIndex((q) => q.id === id)
      const qs = b.questions.filter((q) => q.id !== id)
      setSelectedId(qs[Math.min(i, qs.length - 1)]?.id ?? null)
      return { ...b, questions: qs }
    })
  }

  const move = (from: number, to: number) =>
    setBrief((b) => {
      if (to < 0 || to >= b.questions.length) return b
      const qs = [...b.questions]
      const [q] = qs.splice(from, 1)
      qs.splice(to, 0, q)
      return { ...b, questions: qs }
    })


  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-line px-6 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/dashboard/briefs" aria-label="Back to My Briefs" className="rounded-lg p-1.5 text-app-muted hover:bg-app-hover hover:text-app-text">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <span className="truncate font-medium text-app-text">{brief.title || 'Untitled brief'}</span>
          <span className={`d-tag ${live && !isExpired(stored) ? 'text-accent' : ''}`}>
            {stored.status === 'archived' ? 'Archived' : live ? (isExpired(stored) ? 'Expired' : 'Published') : 'Draft'}
          </span>
          <span className="hidden text-xs text-app-muted sm:inline">{saved ? 'Saved' : 'Saving…'}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-app-line p-0.5" role="tablist" aria-label="Mode">
            {(['edit', 'preview'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-sm ${
                  mode === m ? 'bg-app-hover font-medium text-app-text' : 'text-app-muted hover:text-app-text'
                }`}
              >
                {m === 'edit' ? <PencilLine className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                {m === 'edit' ? 'Edit' : 'Preview'}
              </button>
            ))}
          </div>
          {live ? (
            <button type="button" onClick={() => setShareOpen(true)} className="d-btn-primary">
              <Share2 className="h-4 w-4" aria-hidden /> Share
            </button>
          ) : (
            stored.status !== 'archived' && (
              <button
                type="button"
                onClick={() => {
                  saveBrief(stored.id, brief)
                  setSaved(true)
                  setPublishOpen(true)
                }}
                className="d-btn-primary"
              >
                Publish
              </button>
            )
          )}
        </div>
      </div>

      {live && (
        <div className="flex items-center gap-2.5 border-b border-app-line bg-amber-500/10 px-6 py-2 text-sm text-app-text">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" aria-hidden />
          This brief is live. Changes save as you go and apply to new submissions. Answers already received keep their original questions.
        </div>
      )}


      {mode === 'preview' ? (
        <div className="relative flex-1 overflow-y-auto bg-gradient-to-b from-app-bg to-app-raised px-4 py-8">
          <div className="pointer-events-none absolute inset-x-8 top-6 h-40 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative mx-auto max-w-lg overflow-hidden rounded-2xl border border-app-line bg-white shadow-2xl shadow-black/40">
            {/* browser-window chrome, so the preview reads as the real client page */}
            <div className="flex items-center gap-2 border-b border-app-line bg-app-raised px-4 py-2.5">
              <span className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
              </span>
              <div className="mx-auto flex items-center gap-1.5 rounded-md bg-app-bg px-3 py-1 text-[11px] text-app-muted">
                <Lock className="h-3 w-3" aria-hidden /> {typeof window !== 'undefined' ? window.location.host : 'localhost'}/b/{stored.token ?? 'preview'}
              </div>
            </div>
            <div className="h-1 bg-gradient-to-r from-accent-strong to-accent" />
            <BriefForm
              key={JSON.stringify(brief)}
              brief={brief}
              profile={{ name: profile.name || 'Your name', title: profile.title || 'Your professional title', photo: profile.visible ? profile.photo : undefined }}
              note="Preview. Answers aren't sent anywhere."
            />
          </div>
        </div>
      ) : (
        <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Question list */}
          <div className="px-6 py-6">
            <input
              value={brief.title}
              onChange={(e) => setBrief((b) => ({ ...b, title: e.target.value }))}
              placeholder="Brief title"
              aria-label="Brief title"
              className="w-full bg-transparent text-2xl font-semibold tracking-tight text-app-text outline-none placeholder:text-app-muted"
            />
            <textarea
              value={brief.description}
              onChange={(e) => setBrief((b) => ({ ...b, description: e.target.value }))}
              placeholder="A short note for your client"
              aria-label="Brief description"
              rows={2}
              className="mt-1 w-full resize-none bg-transparent text-sm leading-relaxed text-app-muted outline-none placeholder:text-app-muted/60"
            />

            <TagEditor
              tags={brief.tags ?? []}
              suggestions={knownTags}
              onChange={(tags) => setBrief((b) => ({ ...b, tags }))}
            />

            <ol className="mt-5 space-y-2">
              {brief.questions.map((q, i) => {
                const on = q.id === selectedId
                return (
                  <li
                    key={q.id}
                    draggable
                    onDragStart={() => (dragId.current = q.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      const from = brief.questions.findIndex((x) => x.id === dragId.current)
                      if (from !== -1 && from !== i) move(from, i)
                      dragId.current = null
                    }}
                    onClick={() => setSelectedId(q.id)}
                    className={`group flex cursor-pointer items-start gap-3 rounded-xl border bg-app-card px-3 py-3 transition ${
                      on ? 'border-accent ring-1 ring-accent' : 'border-app-line hover:border-app-muted/50'
                    }`}
                  >
                    <GripVertical className="mt-0.5 h-4 w-4 shrink-0 cursor-grab text-app-muted" aria-hidden />
                    <span className="mt-px w-5 shrink-0 text-sm text-app-muted">{i + 1}.</span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm ${q.label ? 'text-app-text' : 'italic text-app-muted'}`}>
                        {q.label || 'Untitled question'}
                        {q.required && <span className="text-red-500"> *</span>}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <span className="d-tag">{typeLabel(q.type)}</span>
                        {hasOptions(q.type) &&
                          (q.options ?? []).slice(0, 3).map((o) => (
                            <span key={o} className="d-tag text-app-muted">{o}</span>
                          ))}
                        {hasOptions(q.type) && (q.options?.length ?? 0) > 3 && (
                          <span className="d-tag text-app-muted">+{(q.options?.length ?? 0) - 3}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                      <IconBtn label="Move up" onClick={() => move(i, i - 1)} disabled={i === 0}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
                      <IconBtn label="Move down" onClick={() => move(i, i + 1)} disabled={i === brief.questions.length - 1}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
                      <IconBtn label="Duplicate" onClick={() => duplicate(q.id)}><Copy className="h-3.5 w-3.5" /></IconBtn>
                      <IconBtn label="Delete" onClick={() => remove(q.id)}><Trash2 className="h-3.5 w-3.5" /></IconBtn>
                    </div>
                  </li>
                )
              })}
            </ol>

            <button
              type="button"
              onClick={addQuestion}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-app-line py-3 text-sm text-app-muted transition hover:border-accent hover:text-accent"
            >
              <Plus className="h-4 w-4" aria-hidden /> Add question
            </button>
          </div>

          {/* Settings panel */}
          <aside className="border-t border-app-line bg-app-raised px-5 py-6 lg:border-l lg:border-t-0">
            {selected ? (
              <QuestionSettings
                key={selected.id}
                q={selected}
                onChange={(patch) => updateQuestion(selected.id, patch)}
                onType={(t) => changeType(selected.id, t)}
              />
            ) : (
              <p className="text-sm text-app-muted">Select a question to edit it, or add a new one.</p>
            )}
          </aside>
        </div>
      )}
      <PublishBriefModal briefId={stored.id} open={publishOpen} onClose={() => setPublishOpen(false)} onPublished={() => setShareOpen(true)} />
      <ShareModal briefId={stored.id} open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  )
}

function IconBtn({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className="rounded-md p-1.5 text-app-muted hover:bg-app-hover hover:text-app-text disabled:opacity-30"
    >
      {children}
    </button>
  )
}

/** Short label chips for grouping and filtering submissions, with autocomplete from known tags. */
function TagEditor({ tags, suggestions, onChange }: { tags: string[]; suggestions: string[]; onChange: (tags: string[]) => void }) {
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const q = draft.trim().toLowerCase()
  const matches = suggestions
    .filter((s) => !tags.some((t) => t.toLowerCase() === s.toLowerCase()) && (!q || s.toLowerCase().includes(q)))
    .slice(0, 6)
  const showList = open && matches.length > 0

  const add = (raw: string) => {
    const t = raw.trim().slice(0, 24)
    if (t && !tags.some((x) => x.toLowerCase() === t.toLowerCase())) onChange([...tags, t])
    setDraft('')
    setActive(0)
  }
  const remove = (t: string) => onChange(tags.filter((x) => x !== t))

  return (
    <div className="relative mt-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Tag className="h-3.5 w-3.5 text-app-muted" aria-hidden />
        {tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-md bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
            {t}
            <button type="button" aria-label={`Remove tag ${t}`} onClick={() => remove(t)} className="text-accent/70 hover:text-accent">
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            setOpen(true)
            setActive(0)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' && showList) {
              e.preventDefault()
              setActive((i) => (i + 1) % matches.length)
            } else if (e.key === 'ArrowUp' && showList) {
              e.preventDefault()
              setActive((i) => (i - 1 + matches.length) % matches.length)
            } else if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add(showList ? matches[active] : draft)
            } else if (e.key === 'Escape' && open) {
              e.preventDefault()
              setOpen(false)
            } else if (e.key === 'Backspace' && !draft && tags.length) {
              remove(tags[tags.length - 1])
            }
          }}
          onBlur={() => {
            add(draft)
            setOpen(false)
          }}
          placeholder={tags.length ? 'Add tag' : 'Add tags to group submissions'}
          aria-label="Add a tag"
          role="combobox"
          aria-expanded={showList}
          aria-autocomplete="list"
          className="min-w-28 flex-1 bg-transparent text-xs text-app-text outline-none placeholder:text-app-muted/70"
        />
      </div>
      {showList && (
        <ul role="listbox" className="absolute left-5 top-7 z-20 w-48 overflow-hidden rounded-lg border border-app-line bg-app-raised py-1 shadow-xl shadow-black/20">
          {matches.map((s, i) => (
            <li key={s} role="option" aria-selected={i === active}>
              <button
                type="button"
                // onMouseDown so it fires before the input's onBlur
                onMouseDown={(e) => {
                  e.preventDefault()
                  add(s)
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs transition ${
                  i === active ? 'bg-app-hover text-app-text' : 'text-app-muted'
                }`}
              >
                <Tag className="h-3 w-3 shrink-0 text-app-muted" aria-hidden /> {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const fieldClass =
  'mt-1.5 block w-full rounded-lg border border-app-line bg-app-card px-3 py-2 text-sm text-app-text outline-none transition placeholder:text-app-muted focus:border-accent focus:ring-3 focus:ring-accent/20'

function QuestionSettings({
  q,
  onChange,
  onType,
}: {
  q: Question
  onChange: (patch: Partial<Question>) => void
  onType: (t: QuestionType) => void
}) {
  const options = q.options ?? []
  return (
    <div className="space-y-5">
      <h2 className="font-medium text-app-text">Question settings</h2>

      <label className="block text-sm text-app-muted">
        Type
        <select value={q.type} onChange={(e) => onType(e.target.value as QuestionType)} className={fieldClass}>
          {QUESTION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </label>

      <label className="block text-sm text-app-muted">
        Question
        <input
          value={q.label}
          onChange={(e) => onChange({ label: e.target.value })}
          placeholder="What would you like to ask?"
          className={fieldClass}
          autoFocus={!q.label}
        />
        {!q.label && <span className="mt-1 block text-xs text-amber-600">Add the question text.</span>}
      </label>

      <label className="block text-sm text-app-muted">
        Help text <span className="text-app-muted/70">(optional)</span>
        <input
          value={q.help ?? ''}
          onChange={(e) => onChange({ help: e.target.value || undefined })}
          placeholder="Pick up to three."
          className={fieldClass}
        />
      </label>

      {hasOptions(q.type) && (
        <div>
          <p className="text-sm text-app-muted">Options</p>
          <ul className="mt-1.5 space-y-1.5">
            {options.map((o, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <input
                  value={o}
                  onChange={(e) => onChange({ options: options.map((x, j) => (j === i ? e.target.value : x)) })}
                  aria-label={`Option ${i + 1}`}
                  className={fieldClass + ' mt-0'}
                />
                <button
                  type="button"
                  aria-label={`Remove option ${i + 1}`}
                  onClick={() => onChange({ options: options.filter((_, j) => j !== i) })}
                  className="rounded-md p-2 text-app-muted hover:bg-app-hover hover:text-app-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => onChange({ options: [...options, `Option ${options.length + 1}`] })}
            className="mt-2 flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            <Plus className="h-4 w-4" aria-hidden /> Add option
          </button>
          {options.length < 2 && <p className="mt-1 text-xs text-amber-600">Add at least two options.</p>}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-app-line pt-4">
        <span className="text-sm text-app-text">Required</span>
        <button
          type="button"
          role="switch"
          aria-checked={q.required}
          aria-label="Required"
          onClick={() => onChange({ required: !q.required })}
          className={`relative h-5 w-9 rounded-full transition ${q.required ? 'bg-accent-strong' : 'bg-app-line'}`}
        >
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${q.required ? 'left-[18px]' : 'left-0.5'}`} />
        </button>
      </div>
    </div>
  )
}
