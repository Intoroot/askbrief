import { BookOpen, CircleHelp, LifeBuoy, Megaphone } from 'lucide-react'
import { PageShell } from '@/components/app/page-shell'

const items = [
  { icon: BookOpen, title: 'Documentation', text: 'Guides for creating briefs, sharing links and managing submissions.' },
  { icon: CircleHelp, title: 'FAQs', text: 'Quick answers to common questions.' },
  { icon: LifeBuoy, title: 'Contact Support', text: 'Send us a message about a problem or question.' },
  { icon: Megaphone, title: "What's New", text: 'Recent product updates.' },
]

export default function HelpPage() {
  return (
    <PageShell title="Help & Resources" icon={CircleHelp}>
      <div className="grid gap-3 md:grid-cols-2">
        {items.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-4 rounded-xl border border-app-line bg-app-card p-5">
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium text-app-text">{title}</h2>
                <span className="d-tag text-app-muted">Coming soon</span>
              </div>
              <p className="mt-1 text-sm text-app-muted">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </PageShell>
  )
}
