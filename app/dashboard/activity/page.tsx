import { redirect } from 'next/navigation'

// The activity log is now the Audit logs tab in the Organization area.
export default function ActivityPage() {
  redirect('/dashboard/organization?tab=audit')
}
