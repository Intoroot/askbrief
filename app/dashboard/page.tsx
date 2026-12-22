import Link from 'next/link'
import { FilePlus2, FolderPlus, LayoutGrid } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'
import { OverviewBody } from '@/components/app/overview'

export default function OverviewPage() {
  return (
    <PageShell
      title="Overview"
      icon={LayoutGrid}
      action={
        <>
          <Link href="/dashboard/projects" className="d-btn">
            <FolderPlus className="h-4 w-4" aria-hidden /> New Project
          </Link>
          <Link href="/dashboard/briefs/new" className="d-btn-primary">
            <FilePlus2 className="h-4 w-4" aria-hidden /> Create Brief
          </Link>
        </>
      }
    >
      <OverviewBody />
    </PageShell>
  )
}
