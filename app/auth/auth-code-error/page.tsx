import Link from 'next/link'
import { AuthCard } from '@/components/auth/auth-card'

export default function AuthCodeErrorPage() {
  return (
    <AuthCard
      title="Link expired or invalid"
      subtitle="This link has already been used or has expired."
    >
      <p className="text-sm text-app-muted">
        Request a new link and open it in the same browser you used to sign up or reset your
        password.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/login" className="d-btn-primary py-2 flex-1 text-center">
          Back to login
        </Link>
        <Link href="/forgot-password" className="d-btn py-2 flex-1 text-center">
          Reset password
        </Link>
      </div>
    </AuthCard>
  )
}
