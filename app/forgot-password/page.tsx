'use client'

import { useState } from 'react'
import Link from 'next/link'
import { requestPasswordReset } from '@/app/actions/auth'
import { AuthCard, Field, FormMessage } from '@/components/auth/auth-card'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const fd = new FormData()
    fd.set('email', email)
    await requestPasswordReset(fd)

    // Always show the same result: never reveal whether an account exists.
    setLoading(false)
    setSent(true)
  }

  return (
    <AuthCard title="Reset your password" subtitle="We'll email you a link to set a new one.">
      {sent ? (
        <FormMessage type="success">
          If an account exists for <strong>{email}</strong>, a reset link is on its way. Open it in
          this browser.
        </FormMessage>
      ) : (
        <form onSubmit={handleReset} className="space-y-4">
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" disabled={loading} className="d-btn-primary py-2 w-full">
            {loading ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-app-muted">
        <Link href="/login" className="font-medium text-accent hover:underline">
          Back to login
        </Link>
      </p>
    </AuthCard>
  )
}
