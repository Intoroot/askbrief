import { UserRound } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'
import { ProfileEditor } from '@/components/app/profile-editor'

export default function ProfilePage() {
  return (
    <PageShell title="Profile" icon={UserRound} description="Your public professional profile, shown on the briefs you send.">
      <ProfileEditor />
    </PageShell>
  )
}
