import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { Onboarding } from '@/components/onboarding/onboarding'

async function OnboardingForUser() {
  await connection()
  const user = await getUser()
  if (!user) redirect('/login')
  return <Onboarding email={user.email} />
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-app" />}>
      <OnboardingForUser />
    </Suspense>
  )
}
