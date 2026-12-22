'use client'

import { useState } from 'react'
import { AlignLeft, Bold, CheckSquare, Italic, Link2, List, ListOrdered, Underline } from 'lucide-react'
import {
  TASK_PRIORITIES,
  createTask,
  isActiveProject,
  updateTask,
  useDB,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '@/lib/store/db'
import { useTeam } from '@/lib/store/team'
import { useUser } from '@/components/app/user-context'
import { Modal, fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'

const DURATIONS = [30, 45, 60] as const
const today = () => new Date().toISOString().slice(0, 10)

export function TaskFormModal({
  open,
  onClose,
  status = 'To Do',
  task,
}: {
  open: boolean
  onClose: () => void
  status?: TaskStatus
  task?: Task
}) {
  return (
    <Modal open={open} onClose={onClose} title={task ? 'Edit Task' : 'Create New Task'} wide>
      {open && <TaskForm key={task?.id ?? status} onClose={onClose} status={status} task={task} />}
    </Modal>
  )
}

function TaskForm({ onClose, status, task }: { onClose: () => void; status: TaskStatus; task?: Task }) {
  const { email } = useUser()
  const { profile, clients, projects } = useDB()
  const { members } = useTeam()
  const youName = profile.name || email.split('@')[0] || 'You'
  const assignees = Array.from(new Set([youName, ...members.filter((m) => m.status !== 'inactive').map((m) => m.name), ...(task?.assignee ? [task.assignee] : [])]))

  const [name, setName] = useState(task?.name ?? '')
  const [assignee, setAssignee] = useState(task?.assignee ?? youName)
  const [clientId, setClientId] = useState(task?.clientId ?? '')
  const [projectId, setProjectId] = useState(task?.projectId ?? '')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? today())
  const [duration, setDuration] = useState<number>(task?.duration ?? 30)
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'Medium')
  const [billable, setBillable] = useState(task?.billable ?? true)
  const [complete, setComplete] = useState(task?.status === 'Completed')
  const [description, setDescription] = useState(task?.description ?? '')
  const [error, setError] = useState<string | null>(null)

  const save = (asDraft: boolean) => {
    if (!name.trim()) return setError('Give the task a name.')
    const fields = {
      name: name.trim(),
      assignee,
      clientId: clientId || undefined,
      projectId: projectId || undefined,
      dueDate: dueDate || undefined,
      duration,
      billable,
      priority,
      description: description.trim(),
    }
    if (task) {
      // Keep the current column when editing, unless Complete toggles it.
      const nextStatus: TaskStatus = complete ? 'Completed' : task.status === 'Completed' ? 'To Do' : task.status
      // Saving a draft from the editor publishes it.
      updateTask(task.id, { ...fields, status: nextStatus, draft: false })
      toast(task.draft ? 'Draft published' : 'Task updated')
    } else if (asDraft) {
      createTask({ ...fields, status: complete ? 'Completed' : 'To Do', draft: true })
      toast('Saved to Drafts')
    } else {
      createTask({ ...fields, status: complete ? 'Completed' : status })
      toast('Task created')
    }
    onClose()
  }

  const activeProjects = projects.filter(isActiveProject)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save(false)
      }}
      className="space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-app-text">
          Task Name
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Initial intake" className={fieldClass} />
        </label>
        <label className="block text-sm font-medium text-app-text">
          Team Member
          <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className={fieldClass}>
            {assignees.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-app-text">
          Client <span className="font-normal text-app-muted">(optional)</span>
          <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={fieldClass}>
            <option value="">No client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-app-text">
          Duration
          <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={fieldClass}>
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d} Minutes
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-app-text">
          Date
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={fieldClass} />
        </label>
        <label className="block text-sm font-medium text-app-text">
          Project <span className="font-normal text-app-muted">(optional)</span>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={fieldClass}>
            <option value="">No project</option>
            {activeProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid items-end gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-app-text">
          Priority
          <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className={fieldClass}>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-5 pb-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-app-text">
            <input type="checkbox" checked={billable} onChange={(e) => setBillable(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent-strong)]" />
            Billable
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-app-text">
            <input type="checkbox" checked={complete} onChange={(e) => setComplete(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent-strong)]" />
            Complete
          </label>
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-app-text">Descriptions</p>
        <div className="mt-1.5 overflow-hidden rounded-lg border border-app-line bg-app-card focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/20">
          {/* Visual formatting strip, matching the design */}
          <div className="flex items-center gap-1 border-b border-app-line px-2 py-1.5 text-app-muted" aria-hidden>
            {[AlignLeft, Link2, List, CheckSquare, ListOrdered, Bold, Italic, Underline].map((Icon, i) => (
              <span key={i} className="rounded p-1.5 hover:bg-app-hover">
                <Icon className="h-3.5 w-3.5" />
              </span>
            ))}
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Increase community participation"
            aria-label="Task description"
            className="block w-full resize-none bg-transparent px-3 py-2.5 text-sm text-app-text outline-none placeholder:text-app-muted"
          />
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

      <div className="flex justify-end gap-2 border-t border-app-line pt-4">
        {task ? (
          <button type="button" onClick={onClose} className="d-btn py-2">
            Cancel
          </button>
        ) : (
          <button type="button" onClick={() => save(true)} className="d-btn py-2">
            Draft
          </button>
        )}
        <button type="submit" className="d-btn-primary py-2">
          {task ? 'Save changes' : 'Create'}
        </button>
      </div>
    </form>
  )
}
