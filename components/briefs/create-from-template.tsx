'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createBriefFromTemplate } from '@/lib/store/db'

/** Copies the template into a new draft, then opens it in the builder. */
export function CreateFromTemplate({ slug }: { slug: string }) {
  const router = useRouter()
  const done = useRef(false)
  useEffect(() => {
    if (done.current) return
    done.current = true
    createBriefFromTemplate(slug).then((id) => router.replace(id ? `/dashboard/briefs/${id}` : '/dashboard/briefs/new'))
  }, [slug, router])
  return <p className="p-8 text-sm text-app-muted">Creating your brief…</p>
}
