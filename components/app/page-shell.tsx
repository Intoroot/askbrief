import Link from 'next/link'
import { Search, type LucideIcon } from 'lucide-react'
import { Topbar } from './topbar'

export function PageShell({
  title,
  icon: Icon,
  description,
  action,
  tabs,
  search,
  children,
}: {
  title: string
  icon: LucideIcon
  description?: string
  action?: React.ReactNode
  tabs?: React.ReactNode
  /** Shows the (not yet active) search field in the toolbar. */
  search?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-full flex-col">
      <Topbar crumb={title} />
      <div className="px-6 pt-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-strong text-white">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h1 className="text-2xl font-medium tracking-tight text-app-text">{title}</h1>
              {description && <p className="text-sm text-app-muted">{description}</p>}
            </div>
          </div>
          {!tabs && !search && action && <div className="flex items-center gap-2">{action}</div>}
        </div>

        {(tabs || search) && (
          <div className="mt-7 flex flex-wrap items-end justify-between gap-3 border-b border-app-line">
            <div className="-mb-px">{tabs}</div>
            <div className="flex items-center gap-2 pb-3">
              {search && (
                <label className="flex w-52 items-center gap-2 rounded-lg border border-app-line bg-app-raised px-3 py-1.5 text-sm text-app-muted">
                  <Search className="h-4 w-4" aria-hidden />
                  <input
                    disabled
                    placeholder="Search…"
                    aria-label="Search (available once you have data)"
                    className="w-full bg-transparent outline-none placeholder:text-app-muted"
                  />
                </label>
              )}
              {action}
            </div>
          </div>
        )}
      </div>
      <div className="flex-1 px-6 py-6">{children}</div>
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  cta,
}: {
  icon: LucideIcon
  title: string
  text: string
  cta?: { href: string; label: string }
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-app-line px-6 py-14 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-app-line bg-app-card text-accent">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <h2 className="mt-4 font-semibold text-app-text">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-app-muted">{text}</p>
      {cta && (
        <Link href={cta.href} className="d-btn-primary mt-5">
          {cta.label}
        </Link>
      )}
    </div>
  )
}
