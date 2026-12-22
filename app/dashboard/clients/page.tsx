import { Contact } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'
import { ClientsList } from '@/components/clients/clients'

export default function ClientsPage() {
  return (
    <PageShell title="Clients" icon={Contact} description="Created from submissions and projects.">
      <ClientsList />
    </PageShell>
  )
}
