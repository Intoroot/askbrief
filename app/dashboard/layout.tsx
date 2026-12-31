import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { LOCAL_MODE } from '@/lib/local-mode'
import { Sidebar } from '@/components/app/sidebar'
import { UserProvider } from '@/components/app/user-context'
import { Toaster } from '@/components/ui/toast'

async function AuthedShell({ children }: { children: React.ReactNode }) {
  await connection()
  const user = await getUser()
  // The proxy already redirects anonymous users; this is the server-side check.
  if (!user) redirect('/login')
  const email = user.email

  return (
    <UserProvider email={email} local={LOCAL_MODE}>
      <div className="flex min-h-screen flex-col bg-app text-app-text lg:flex-row">
        <Sidebar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <Toaster />
    </UserProvider>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-app" />}>
      <AuthedShell>{children}</AuthedShell>
    </Suspense>
  )
}
