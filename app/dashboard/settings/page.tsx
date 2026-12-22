import { Settings as SettingsIcon } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'
import { Settings } from '@/components/app/settings'

export default function SettingsPage() {
  return (
    <PageShell title="Settings" icon={SettingsIcon}>
      <Settings />
    </PageShell>
  )
}
