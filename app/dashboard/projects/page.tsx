import { FolderKanban } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'
import { ProjectsBoard } from '@/components/projects/projects-board'

export default function ProjectsPage() {
  return (
    <PageShell title="Projects" icon={FolderKanban}>
      <ProjectsBoard />
    </PageShell>
  )
}
