'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { UploadCloud, X } from 'lucide-react'
import { createProject, createTask, useDB, type ProjectStatus } from '@/lib/store/db'
import { useUser } from '@/components/app/user-context'
import { Modal, fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'

export type ProjectPrefill = {
  name?: string
  clientName?: string
  clientEmail?: string
  clientId?: string
  description?: string
  briefId?: string
  submissionId?: string
}

const today = () => new Date().toISOString().slice(0, 10)
const STATUSES: ProjectStatus[] = ['New', 'In Progress', 'On Hold', 'Completed']
const TAG_SUGGESTIONS = ['Logo', 'Branding', 'Web Design', 'Social Media', 'Print']
const MAX_TAGS = 20
const STARTER_SUGGESTIONS = ['Review the brief', 'Kickoff call', 'First draft', 'Client review', 'Deliver']
const MAX_STARTER_TASKS = 20

export function ProjectFormModal({
  open,
  onClose,
  prefill,
  status = 'New',
}: {
  open: boolean
  onClose: () => void
  prefill?: ProjectPrefill
  status?: ProjectStatus
}) {
  return (
    <Modal open={open} onClose={onClose} title="Create a new project" wide>
      {open && <ProjectForm key={JSON.stringify(prefill)} onClose={onClose} prefill={prefill} status={status} />}
    </Modal>
  )
}

function ProjectForm({ onClose, prefill, status }: { onClose: () => void; prefill?: ProjectPrefill; status: ProjectStatus }) {
  const router = useRouter()
  const { profile } = useDB()
  const { email } = useUser()
  const youName = profile.name || email.split('@')[0] || 'You'
  const fromSubmission = !!prefill?.submissionId
  const [name, setName] = useState(prefill?.name ?? '')
  const [clientName, setClientName] = useState(prefill?.clientName ?? '')
  const [clientEmail, setClientEmail] = useState(prefill?.clientEmail ?? '')
  const [description, setDescription] = useState(prefill?.description ?? '')
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>(status)
  const [startDate, setStartDate] = useState(today())
  const [deadline, setDeadline] = useState('')
  const [cover, setCover] = useState<string | undefined>(undefined)
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  // Converting an accepted brief into a project seeds a couple of first tasks.
  const [starterTasks, setStarterTasks] = useState<string[]>(fromSubmission ? ['Review the brief', 'Kickoff call'] : [])
  const [taskInput, setTaskInput] = useState('')
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const addStarter = (t: string) => {
    const v = t.trim()
    if (!v || starterTasks.some((x) => x.toLowerCase() === v.toLowerCase()) || starterTasks.length >= MAX_STARTER_TASKS) return
    setStarterTasks((x) => [...x, v])
    setTaskInput('')
  }

  const readImage = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('Choose an image file.')
    if (file.size > 512 * 1024) return setError('Use an image under 512 KB.')
    setError(null)
    const r = new FileReader()
    r.onload = () => setCover(r.result as string)
    r.readAsDataURL(file)
  }

  const addTag = (t: string) => {
    const v = t.trim()
    if (!v || tags.some((x) => x.toLowerCase() === v.toLowerCase()) || tags.length >= MAX_TAGS) return
    setTags((x) => [...x, v])
    setTagInput('')
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Give the project a name.')
    if (!clientName.trim()) return setError('Add the client’s name.')
    if (deadline && deadline < startDate) return setError('The deadline can’t be before the start date.')
    const res = await createProject({
      name: name.trim(),
      clientName,
      clientEmail,
      clientId: prefill?.clientId,
      description: description.trim(),
      status: projectStatus,
      startDate,
      deadline: deadline || undefined,
      briefId: prefill?.briefId,
      submissionId: prefill?.submissionId,
      cover,
      tags: tags.length ? tags : undefined,
    })
    if (res.error) return setError(res.error)
    if (res.id) {
      for (const t of starterTasks)
        await createTask({ name: t, projectId: res.id, clientId: prefill?.clientId, assignee: youName, priority: 'Medium', status: 'To Do', description: '' })
    }
    toast(starterTasks.length ? `Project created with ${starterTasks.length} task${starterTasks.length === 1 ? '' : 's'}` : 'Project created')
    onClose()
    router.push(`/dashboard/projects/${res.id}`)
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="-mt-3 text-sm text-app-muted">Set up a project and track it through to delivery.</p>

      {cover ? (
        <div className="relative overflow-hidden rounded-xl border border-app-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt="" className="h-40 w-full object-cover" />
          <button type="button" onClick={() => setCover(undefined)} aria-label="Remove cover" className="absolute right-2 top-2 rounded-lg bg-black/50 p-1.5 text-white transition hover:bg-black/70">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            readImage(e.dataTransfer.files?.[0])
          }}
          className={`flex w-full flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition ${
            dragging ? 'border-accent bg-accent/5' : 'border-app-line hover:border-app-muted/60'
          }`}
        >
          <UploadCloud className="h-6 w-6 text-app-muted" aria-hidden />
          <p className="mt-2 text-sm font-medium text-app-text">Upload a cover image</p>
          <p className="text-xs text-app-muted">Drag and drop, or click to browse (512 KB max)</p>
        </button>
      )}
      <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="Upload cover image" onChange={(e) => readImage(e.target.files?.[0])} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-app-text">
          Project name
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Atlas Coffee logo" className={fieldClass} />
        </label>
        <label className="block text-sm font-medium text-app-text">
          Status
          <select value={projectStatus} onChange={(e) => setProjectStatus(e.target.value as ProjectStatus)} className={fieldClass}>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-app-text">
          Client name
          <input value={clientName} onChange={(e) => setClientName(e.target.value)} disabled={!!prefill?.clientId} className={fieldClass + ' disabled:opacity-70'} />
        </label>
        <label className="block text-sm font-medium text-app-text">
          Client email <span className="font-normal text-app-muted">(optional)</span>
          <input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} disabled={!!prefill?.clientId} placeholder="name@company.com" className={fieldClass + ' disabled:opacity-70'} />
        </label>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-app-text">
            Tags <span className="font-normal text-app-muted">(optional)</span>
          </span>
          <span className="text-xs text-app-muted">{MAX_TAGS - tags.length} tags remaining</span>
        </div>
        <div className="mt-2 rounded-lg border border-app-line bg-app-card p-2">
          {tags.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-md bg-app-hover px-2 py-1 text-xs text-app-text">
                  {t}
                  <button type="button" onClick={() => setTags((x) => x.filter((y) => y !== t))} aria-label={`Remove ${t}`} className="text-app-muted hover:text-app-text">
                    <X className="h-3 w-3" aria-hidden />
                  </button>
                </span>
              ))}
            </div>
          )}
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addTag(tagInput)
              }
            }}
            placeholder="Type a tag and press Enter"
            className="w-full bg-transparent px-1 text-sm text-app-text outline-none placeholder:text-app-muted"
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {TAG_SUGGESTIONS.filter((s) => !tags.some((t) => t.toLowerCase() === s.toLowerCase())).map((s) => (
            <button key={s} type="button" onClick={() => addTag(s)} className="inline-flex items-center gap-1 rounded-md border border-app-line px-2 py-1 text-xs text-app-muted transition hover:border-accent hover:text-accent">
              + {s}
            </button>
          ))}
        </div>
      </div>

      <label className="block text-sm font-medium text-app-text">
        Description <span className="font-normal text-app-muted">(optional)</span>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={fieldClass + ' resize-none'} />
      </label>

      <div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-app-text">
            Starter tasks <span className="font-normal text-app-muted">(optional)</span>
          </span>
          <span className="text-xs text-app-muted">{fromSubmission ? 'From the accepted brief' : 'Added to the project board'}</span>
        </div>
        <div className="mt-2 rounded-lg border border-app-line bg-app-card p-2">
          {starterTasks.length > 0 && (
            <ul className="mb-2 space-y-1">
              {starterTasks.map((t, i) => (
                <li key={t} className="flex items-center justify-between gap-2 rounded-md bg-app-hover px-2.5 py-1.5 text-sm text-app-text">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="text-xs text-app-muted">{i + 1}.</span>
                    <span className="truncate">{t}</span>
                  </span>
                  <button type="button" onClick={() => setStarterTasks((x) => x.filter((y) => y !== t))} aria-label={`Remove ${t}`} className="text-app-muted hover:text-app-text">
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <input
            value={taskInput}
            onChange={(e) => setTaskInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addStarter(taskInput)
              }
            }}
            placeholder="Add a task and press Enter"
            className="w-full bg-transparent px-1 text-sm text-app-text outline-none placeholder:text-app-muted"
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {STARTER_SUGGESTIONS.filter((s) => !starterTasks.some((t) => t.toLowerCase() === s.toLowerCase())).map((s) => (
            <button key={s} type="button" onClick={() => addStarter(s)} className="inline-flex items-center gap-1 rounded-md border border-app-line px-2 py-1 text-xs text-app-muted transition hover:border-accent hover:text-accent">
              + {s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-app-text">
          Start date
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required className={fieldClass} />
        </label>
        <label className="block text-sm font-medium text-app-text">
          Deadline <span className="font-normal text-app-muted">(optional)</span>
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={fieldClass} />
        </label>
      </div>

      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-app-line pt-4">
        <button type="button" onClick={onClose} className="d-btn py-2">
          Cancel
        </button>
        <button type="submit" className="d-btn-primary py-2">
          Create project
        </button>
      </div>
    </form>
  )
}
