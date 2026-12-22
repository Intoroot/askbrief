import { Suspense } from 'react'
import { BriefEditorRoute } from '@/components/briefs/editor-route'

export default function BriefEditorPage() {
  return <Suspense fallback={null}>
      <BriefEditorRoute />
    </Suspense>
}
