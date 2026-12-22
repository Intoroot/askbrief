'use client'

import { useState } from 'react'
import { Lock, Mail } from 'lucide-react'
import { signUp } from '@/app/actions/auth'
import { AuthCard, Field, FormMessage } from '@/components/auth/auth-card'

const MIN_PASSWORD = 8

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSignup(e: React.FormEvent) {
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
    fd.set('email', email)
    fd.set('password', password)
    // On success the server action creates the account and redirects to /onboarding.
    const res = await signUp(fd)
    if (res?.error) {
      setError(res.error)
      setLoading(false)
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Start collecting better project briefs."
    >
      <form onSubmit={handleSignup} className="space-y-4">
        <Field
          label="Email address"
          type="email"
          autoComplete="email"
          required
          placeholder="you@studio.com"
          icon={<Mail className="h-4 w-4" aria-hidden />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          required
          placeholder="••••••••"
          icon={<Lock className="h-4 w-4" aria-hidden />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Field
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          required
          placeholder="••••••••"
          icon={<Lock className="h-4 w-4" aria-hidden />}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <p className="text-xs text-app-muted">At least {MIN_PASSWORD} characters.</p>
        {error && <FormMessage type="error">{error}</FormMessage>}
        <button type="submit" disabled={loading} className="d-btn-primary w-full py-2.5">
          {loading ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
    </AuthCard>
  )
}
