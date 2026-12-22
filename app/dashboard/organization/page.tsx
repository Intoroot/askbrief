import { Building2 } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'
import { Organization } from '@/components/app/organization'

export default function OrganizationPage() {
  return (
    <PageShell title="Organization" icon={Building2}>
      <Organization />
    </PageShell>
  )
}
