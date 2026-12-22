'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { resetPassword } from '@/app/actions/auth'
import { AuthCard, Field, FormMessage } from '@/components/auth/auth-card'

const MIN_PASSWORD = 8

function ResetPasswordForm() {
  const token = useSearchParams().get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`)
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    const fd = new FormData()
    fd.set('token', token)
    fd.set('password', password)
    const res = await resetPassword(fd)
    if (res?.error) {
      setError(res.error)
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Set a new password">
      <form onSubmit={handleUpdate} className="space-y-4">
        <Field
          label="New password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Field
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        {error && <FormMessage type="error">{error}</FormMessage>}
        <button type="submit" disabled={loading} className="d-btn-primary py-2 w-full">
          {loading ? 'Saving…' : 'Update password'}
        </button>
      </form>
    </AuthCard>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthCard title="Set a new password"><div className="h-48" /></AuthCard>}>
      <ResetPasswordForm />
    </Suspense>
  )
}
