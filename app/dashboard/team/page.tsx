import { redirect } from 'next/navigation'

// Team now lives inside the Organization area (Members tab).
export default function TeamPage() {
  redirect('/dashboard/organization?tab=members')
}
