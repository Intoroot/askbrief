import { Suspense } from 'react'
import type { Metadata } from 'next'
import { connection } from 'next/server'
import { getPublicBrief } from '@/app/actions/public'
import { PublicBrief } from '@/components/briefs/public-brief'

// Public brief pages are never indexed (spec, Section 9).
export const metadata: Metadata = { robots: { index: false, follow: false } }
export const instant = false

async function BriefLoader({ token }: { token: string }) {
  await connection()
  const data = token === 'demo' ? null : await getPublicBrief(token)
  return <PublicBrief token={token} data={data} />
}

export default async function PublicBriefPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <main className="min-h-screen bg-gray-100 px-3 py-6 sm:py-12">
      <div className="mx-auto max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <Suspense fallback={<div className="h-[560px]" />}>
          <BriefLoader token={token} />
        </Suspense>
      </div>
      <p className="mt-6 text-center text-xs text-gray-500">Made with askbrief</p>
    </main>
  )
}
