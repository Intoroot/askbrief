import { Suspense } from 'react'
import type { Metadata } from 'next'
import { connection } from 'next/server'
import { getPublicReview } from '@/app/actions/public'
import { PublicReview } from '@/components/reviews/public-review'

// Public review pages are never indexed.
export const metadata: Metadata = { robots: { index: false, follow: false } }
export const instant = false

async function ReviewLoader({ token }: { token: string }) {
  await connection()
  const data = await getPublicReview(token)
  return <PublicReview token={token} data={data} />
}

export default async function PublicReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <main className="min-h-screen bg-gray-100 px-3 py-6 sm:py-12">
      <div className="mx-auto max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <Suspense fallback={<div className="h-[420px]" />}>
          <ReviewLoader token={token} />
        </Suspense>
      </div>
      <p className="mt-6 text-center text-xs text-gray-500">Made with askbrief</p>
    </main>
  )
}
