import { ExternalLink, FilePlus2 } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'
import { CreateBriefHome } from '@/components/briefs/create-brief-home'

export default function CreateBriefPage() {
  return (
    <PageShell
      title="Create Brief"
      icon={FilePlus2}
      description="Start from a ready-made template."
      action={
        <a href="/b/demo" target="_blank" rel="noreferrer" className="d-btn">
          <ExternalLink className="h-4 w-4" aria-hidden /> See what clients see
        </a>
      }
    >
      <CreateBriefHome />
    </PageShell>
  )
}
