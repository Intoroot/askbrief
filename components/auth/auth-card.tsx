'use client'

import { useState } from 'react'
import { Eye, EyeOff, Globe } from 'lucide-react'
import { siteUrl } from '@/lib/urls'

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <main className="flex min-h-screen bg-app text-app-text">
      <div className="flex w-full flex-col px-6 py-6 lg:px-14">
        <div className="flex items-center justify-between">
          <a href={siteUrl('/')} className="text-lg font-semibold">
            askbrief
          </a>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-app-muted">{subtitle}</p>}
          </div>
          <div className="mt-8">{children}</div>
        </div>

        <div className="flex items-center justify-between text-xs text-app-muted">
          <span>© 2026 askbrief</span>
          <span className="flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5" aria-hidden /> ENG
          </span>
        </div>
      </div>
    </main>
  )
}

export function Field({
  label,
  icon,
  type,
  ...props
}: { label: string; icon?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword ? (show ? 'text' : 'password') : type
  return (
    <label className="block">
      <span className="text-sm font-medium text-app-text">{label}</span>
      <div className="relative mt-1.5">
        {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-app-muted">{icon}</span>}
        <input
          {...props}
          type={inputType}
          className={`block w-full rounded-lg border border-app-line bg-app-card py-2.5 text-sm text-app-text outline-none transition placeholder:text-app-muted focus:border-accent focus:ring-3 focus:ring-accent/20 ${
            icon ? 'pl-9' : 'pl-3'
          } ${isPassword ? 'pr-10' : 'pr-3'}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-app-muted transition hover:text-app-text"
          >
            {show ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        )}
      </div>
    </label>
  )
}

export function FormMessage({ type, children }: { type: 'error' | 'success'; children: React.ReactNode }) {
  return (
    <p
      role={type === 'error' ? 'alert' : 'status'}
      className={
        type === 'error'
          ? 'rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-app-text'
          : 'rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-app-text'
      }
    >
      {children}
    </p>
  )
}
