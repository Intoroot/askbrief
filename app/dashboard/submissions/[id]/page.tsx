import { Suspense } from 'react'
import { SubmissionDetail } from '@/components/submissions/submission-detail'

export default function SubmissionPage() {
  return <Suspense fallback={null}>
      <SubmissionDetail />
    </Suspense>
}
