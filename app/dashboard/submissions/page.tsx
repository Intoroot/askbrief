import { Inbox } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'
import { SubmissionsList } from '@/components/submissions/submissions-list'

export default function SubmissionsPage() {
  return (
    <PageShell title="Submissions" icon={Inbox}>
      <SubmissionsList />
    </PageShell>
  )
}
