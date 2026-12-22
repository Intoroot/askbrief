// Tasks: assign work to team members and track it through to done.
import { ListChecks } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'
import { TasksBoard } from '@/components/tasks/tasks-board'

export default function TasksPage() {
  return (
    <PageShell title="Tasks" icon={ListChecks} description="Assign work to your team and track it through to done.">
      <TasksBoard />
    </PageShell>
  )
}
