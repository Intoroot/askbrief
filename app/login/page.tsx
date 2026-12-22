'use client'

import { useState } from 'react'
import { Lock, Mail } from 'lucide-react'
import { signIn } from '@/app/actions/auth'
import { AuthCard, Field, FormMessage } from '@/components/auth/auth-card'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const fd = new FormData()
    fd.set('email', email)
    fd.set('password', password)
    // On success the server action redirects to /dashboard; only errors return here.
    const res = await signIn(fd)
    if (res?.error) {
      setError(res.error)
      setLoading(false)
    }
  }

  return (
    <AuthCard
      title="Login to your account"
      subtitle="Enter your details to log in."
    >
      <form onSubmit={handleLogin} className="space-y-4">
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
          autoComplete="current-password"
          required
          placeholder="••••••••"
          icon={<Lock className="h-4 w-4" aria-hidden />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm text-app-muted">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4 w-4 rounded accent-[var(--color-accent-strong)]"
          />
          Keep me logged in
        </label>
        {error && <FormMessage type="error">{error}</FormMessage>}
        <button type="submit" disabled={loading} className="d-btn-primary w-full py-2.5">
          {loading ? 'Logging in…' : 'Login'}
        </button>
      </form>
    </AuthCard>
  )
}
