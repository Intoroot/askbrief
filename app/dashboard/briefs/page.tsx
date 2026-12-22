import Link from 'next/link'
import { FileText, Plus } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'
import { BriefsList } from '@/components/briefs/briefs-list'

export default function BriefsPage() {
  return (
    <PageShell
      title="My Briefs"
      icon={FileText}
      action={
        <Link href="/dashboard/briefs/new" className="d-btn-primary">
          <Plus className="h-4 w-4" aria-hidden /> Create Brief
        </Link>
      }
    >
      <BriefsList />
    </PageShell>
  )
}
