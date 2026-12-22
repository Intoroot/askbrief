import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-6xl font-bold text-app-text">404</h1>
      <p className="text-lg text-app-muted">This page doesn&apos;t exist.</p>
      <Link href="/" className="mt-2 text-sm text-accent underline underline-offset-4 hover:text-accent-strong">
        Go home
      </Link>
    </div>
  )
}
