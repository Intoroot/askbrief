'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useDB, useHydrated } from '@/lib/store/db'
import { Builder } from './builder'

export function BriefEditorRoute() {
  const { id } = useParams<{ id: string }>()
  const hydrated = useHydrated()
  const { briefs } = useDB()
  const brief = briefs.find((b) => b.id === id)
  if (!hydrated) return null
  if (!brief)
    return (
      <div className="p-10 text-center">
        <p className="font-medium text-app-text">This brief doesn&apos;t exist</p>
        <p className="mt-1 text-sm text-app-muted">It may have been deleted.</p>
        <Link href="/dashboard/briefs" className="d-btn mt-4">Back to My Briefs</Link>
      </div>
    )
  return <Builder key={brief.id} stored={brief} />
}
