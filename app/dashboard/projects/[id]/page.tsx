import { Suspense } from 'react'
import { ProjectDetail } from '@/components/projects/project-detail'

export default function ProjectPage() {
  return <Suspense fallback={null}>
      <ProjectDetail />
    </Suspense>
}
