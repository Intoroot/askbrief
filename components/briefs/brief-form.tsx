'use client'

import { useMemo, useRef, useState } from 'react'
import { Check, Paperclip, Upload, X } from 'lucide-react'
import {
  MAX_FILES_PER_QUESTION,
  MAX_FILE_BYTES,
  hasOptions,
  type BriefContent,
  type Question,
} from '@/lib/briefs/types'
import type { StoredFile } from '@/lib/store/db'

type Answer = string | string[] | File[]
type Answers = Record<string, Answer>

const PER_STEP = 2
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isEmpty(a: Answer | undefined) {
  if (a === undefined) return true
  if (typeof a === 'string') return a.trim() === ''
  return a.length === 0
}

function validate(q: Question, a: Answer | undefined): string | null {
  if (q.required && isEmpty(a)) return 'Answer this question to continue.'
  if (q.type === 'email' && typeof a === 'string' && a && !EMAIL_RE.test(a)) return 'Enter an email like name@company.com.'
  return null
}

function displayAnswer(q: Question, a: Answer | undefined) {
  if (isEmpty(a)) return '—'
  if (q.type === 'file') return (a as File[]).map((f) => f.name).join(', ')
  if (Array.isArray(a)) return (a as string[]).join(', ')
  return a as string
}

export type BriefProfile = { name: string; title?: string; photo?: string }

export type SubmittedAnswers = Record<string, string | string[] | StoredFile[]>

/** An upload error whose message is written for the client. */
export class UploadFailed extends Error {}

export type SubmitResult = { ok: boolean; reason?: 'files' }

/**
 * The client-facing brief form. Used on the public page and in the builder's preview.
 * Without `onSubmit` and `uploadFile`, nothing is sent anywhere.
 */
export function BriefForm({
  brief,
  profile,
  note,
  onSubmit,
  uploadFile,
  closed,
}: {
  brief: BriefContent
  profile: BriefProfile
  /** Short line shown under the form, e.g. that this is a preview. */
  note?: string
  /** Called with the answers, after the files are uploaded. */
  onSubmit?: (answers: SubmittedAnswers) => Promise<SubmitResult>
  /** Uploads one file. Throws UploadFailed if the server refuses it. */
  uploadFile?: (file: File) => Promise<StoredFile>
  /** The brief has expired: view only. */
  closed?: boolean
}) {
  const steps = useMemo(() => {
    const out: Question[][] = []
    for (let i = 0; i < brief.questions.length; i += PER_STEP) out.push(brief.questions.slice(i, i + PER_STEP))
    return out
  }, [brief.questions])

  const [step, setStep] = useState(0) // steps.length = review screen
  const [answers, setAnswers] = useState<Answers>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [progress, setProgress] = useState('')
  // Files already uploaded, so trying again only sends the missing ones.
  const uploaded = useRef(new Map<File, StoredFile>())

  const submit = async () => {
    if (submitting) return // no double submit
    setSubmitting(true)
    setSubmitError(null)
    const isFiles = (v: Answer): v is File[] => Array.isArray(v) && v[0] instanceof File
    const all = Object.values(answers).flatMap((v) => (isFiles(v) ? v : []))
    const out: SubmittedAnswers = {}
    let error: string | null = null
    try {
      if (uploadFile) {
        for (const [i, file] of all.entries()) {
          if (uploaded.current.has(file)) continue
          setProgress(`Uploading file ${i + 1} of ${all.length}…`)
          uploaded.current.set(file, await uploadFile(file))
        }
      }
      setProgress('')
      for (const [k, v] of Object.entries(answers)) {
        out[k] = isFiles(v) ? v.map((f) => uploaded.current.get(f) ?? { name: f.name, size: f.size }) : (v as string | string[])
      }
      const res = onSubmit ? await onSubmit(out) : { ok: true }
      if (!res.ok && res.reason === 'files') {
        uploaded.current.clear()
        error = 'Your files need to be sent again. Press Submit brief once more.'
      } else if (!res.ok) error = 'This brief is no longer accepting submissions.'
    } catch (e) {
      error = e instanceof UploadFailed ? e.message : 'Something went wrong. Check your connection and try again.'
    }
    setProgress('')
    if (!error) return setDone(true)
    setSubmitError(error)
    setSubmitting(false)
  }

  const total = steps.length
  const reviewing = step >= total
  const set = (id: string, a: Answer) => {
    setAnswers((prev) => ({ ...prev, [id]: a }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  const next = () => {
    const errs: Record<string, string> = {}
    for (const q of steps[step] ?? []) {
      const e = validate(q, answers[q.id])
      if (e) errs[q.id] = e
    }
    setErrors(errs)
    if (Object.keys(errs).length === 0) setStep((s) => s + 1)
  }

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  if (done) {
    return (
      <div className="flex flex-col items-center px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <Check className="h-7 w-7" aria-hidden />
        </span>
        <h2 className="mt-5 text-xl font-semibold text-gray-900">Brief submitted</h2>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-gray-600">
          {profile.name} has your answers. They&apos;ll contact you about next steps.
        </p>
        <p className="mt-6 text-xs text-gray-500">Need to change something? Contact {profile.name} directly.</p>
        {note && <p className="mt-6 rounded-md bg-amber-50 px-3 py-1.5 text-xs text-amber-800">{note}</p>}
      </div>
    )
  }

  if (brief.questions.length === 0) {
    return <p className="px-6 py-16 text-center text-sm text-gray-500">This brief has no questions yet.</p>
  }

  return (
    <div className="flex min-h-[560px] flex-col px-5 py-6 sm:px-7">
      <div className="flex items-center gap-3">
        {profile.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.photo} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-800 text-xs font-semibold text-white">
            {initials || '?'}
          </span>
        )}
        <div className="leading-tight">
          <p className="text-sm font-medium text-gray-900">{profile.name}</p>
          {profile.title && <p className="text-xs text-gray-500">{profile.title}</p>}
        </div>
      </div>

      <h1 className="mt-6 text-xl font-semibold tracking-tight text-gray-900">{brief.title || 'Untitled brief'}</h1>
      {brief.description && <p className="mt-1 text-sm leading-relaxed text-gray-600">{brief.description}</p>}

      {closed && (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          This brief is closed and no longer accepts answers. Contact {profile.name} if you still need to send one.
        </p>
      )}

      <div className="mt-5 flex justify-between text-xs text-gray-500">
        <span>{reviewing ? 'Review your answers' : `Step ${step + 1} of ${total}`}</span>
        <span>Fields with * are required</span>
      </div>
      <div className="mt-2 h-1 rounded-full bg-gray-200" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(step, total)}>
        <div className="h-1 rounded-full bg-brand-500 transition-all" style={{ width: `${(Math.min(step, total) / total) * 100}%` }} />
      </div>

      <div className="mt-6 flex-1">
        {reviewing ? (
          <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {brief.questions.map((q, i) => (
              <div key={q.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <dt className="text-gray-500">{q.label || 'Untitled question'}</dt>
                  <dd className="mt-0.5 break-words text-gray-900">{displayAnswer(q, answers[q.id])}</dd>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(Math.floor(i / PER_STEP))}
                  className="shrink-0 text-xs font-medium text-brand-700 hover:underline"
                >
                  Edit
                </button>
              </div>
            ))}
          </dl>
        ) : (
          <div className="space-y-6">
            {steps[step].map((q) => (
              <Field key={q.id} q={q} value={answers[q.id]} error={errors[q.id]} onChange={(a) => set(q.id, a)} />
            ))}
          </div>
        )}
      </div>

      {reviewing && (
        <p className="mt-4 text-xs text-gray-500">After you submit, you can&apos;t change your answers.</p>
      )}
      {submitError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {submitError}
        </p>
      )}
      <div className="mt-5 flex gap-3">
        {step > 0 && (
          <button type="button" onClick={() => setStep((s) => s - 1)} className="btn-secondary flex-1 py-2.5">
            Back
          </button>
        )}
        {reviewing ? (
          <button type="button" onClick={submit} disabled={closed || submitting} className="btn-primary flex-[2] py-2.5">
            {submitting ? progress || 'Submitting…' : 'Submit brief'}
          </button>
        ) : (
          <button type="button" onClick={next} className="btn-primary flex-[2] py-2.5">
            {step === total - 1 ? 'Review answers' : 'Continue'}
          </button>
        )}
      </div>
      {note && <p className="mt-4 text-center text-xs text-gray-500">{note}</p>}
    </div>
  )
}

function Field({
  q,
  value,
  error,
  onChange,
}: {
  q: Question
  value: Answer | undefined
  error?: string
  onChange: (a: Answer) => void
}) {
  const id = `q-${q.id}`
  const inputClass =
    'mt-2 block w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100 ' +
    (error ? 'border-red-400' : 'border-gray-300')

  let control: React.ReactNode
  if (q.type === 'long_text') {
    control = <textarea id={id} rows={4} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} className={inputClass} />
  } else if (hasOptions(q.type)) {
    const multi = q.type === 'multiple_choice'
    const selected = multi ? ((value as string[]) ?? []) : [(value as string) ?? '']
    control = (
      <div role={multi ? 'group' : 'radiogroup'} aria-labelledby={`${id}-label`} className="mt-2 flex flex-wrap gap-2">
        {(q.options ?? []).filter(Boolean).map((opt) => {
          const on = selected.includes(opt)
          return (
            <button
              key={opt}
              type="button"
              role={multi ? 'checkbox' : 'radio'}
              aria-checked={on}
              onClick={() =>
                onChange(multi ? (on ? selected.filter((s) => s !== opt) : [...selected, opt]) : on ? '' : opt)
              }
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition ${
                on ? 'border-brand-500 bg-brand-50 font-medium text-brand-700' : 'border-gray-300 text-gray-700 hover:border-gray-400'
              }`}
            >
              {on && <Check className="h-3.5 w-3.5" aria-hidden />}
              {opt}
            </button>
          )
        })}
      </div>
    )
  } else if (q.type === 'file') {
    control = <FilePicker id={id} files={(value as File[]) ?? []} onChange={onChange} />
  } else {
    const type = q.type === 'email' ? 'email' : q.type === 'phone' ? 'tel' : q.type === 'date' ? 'date' : 'text'
    control = <input id={id} type={type} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} className={inputClass} />
  }

  return (
    <div>
      <label id={`${id}-label`} htmlFor={id} className="block text-sm font-medium text-gray-900">
        {q.label || 'Untitled question'}
        {q.required && <span className="text-red-600"> *</span>}
      </label>
      {q.help && <p className="mt-0.5 text-xs text-gray-500">{q.help}</p>}
      {control}
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

function FilePicker({ id, files, onChange }: { id: string; files: File[]; onChange: (f: File[]) => void }) {
  const [msg, setMsg] = useState<string | null>(null)
  return (
    <div className="mt-2">
      <label
        htmlFor={id}
        className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-gray-300 px-4 py-5 text-center text-sm text-gray-600 transition hover:border-gray-400"
      >
        <Upload className="h-5 w-5 text-gray-500" aria-hidden />
        <span className="mt-1">Add files</span>
        <span className="text-xs text-gray-400">Up to {MAX_FILES_PER_QUESTION} files, 10 MB each</span>
      </label>
      <input
        id={id}
        type="file"
        multiple
        className="sr-only"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? [])
          const tooBig = picked.filter((f) => f.size > MAX_FILE_BYTES)
          const ok = picked.filter((f) => f.size <= MAX_FILE_BYTES)
          const merged = [...files, ...ok].slice(0, MAX_FILES_PER_QUESTION)
          setMsg(
            tooBig.length
              ? `${tooBig.map((f) => f.name).join(', ')} is over 10 MB and wasn't added.`
              : files.length + ok.length > MAX_FILES_PER_QUESTION
                ? `Only ${MAX_FILES_PER_QUESTION} files can be added.`
                : null,
          )
          onChange(merged)
          e.target.value = ''
        }}
      />
      {msg && <p className="mt-1.5 text-xs text-red-600">{msg}</p>}
      {files.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-sm">
              <span className="flex min-w-0 items-center gap-2 text-gray-800">
                <Paperclip className="h-3.5 w-3.5 shrink-0 text-gray-500" aria-hidden />
                <span className="truncate">{f.name}</span>
              </span>
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
