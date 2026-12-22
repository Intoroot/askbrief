import type { ReviewStatus } from '@/lib/store/db'

/** Status pill styling. Uses plain Tailwind colors so it reads on the dark dashboard
 *  and the light public review page alike. */
export const reviewStatusClass: Record<ReviewStatus, string> = {
  'Pending Review': 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  'Changes Requested': 'bg-red-500/15 text-red-600 dark:text-red-400',
  Approved: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  Superseded: 'bg-slate-500/15 text-slate-500 dark:text-slate-400',
  Revoked: 'bg-slate-500/15 text-slate-500 dark:text-slate-400',
}

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${reviewStatusClass[status]}`}>{status}</span>
  )
}
