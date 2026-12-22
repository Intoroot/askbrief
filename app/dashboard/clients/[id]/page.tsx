import { Suspense } from 'react'
import { ClientDetail } from '@/components/clients/clients'

export default function ClientPage() {
  return <Suspense fallback={null}>
      <ClientDetail />
    </Suspense>
}
