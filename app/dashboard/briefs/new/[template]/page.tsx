import { notFound } from 'next/navigation'
import { getTemplate } from '@/lib/briefs/templates'
import { CreateFromTemplate } from '@/components/briefs/create-from-template'

export const instant = false

export default async function NewFromTemplatePage({ params }: { params: Promise<{ template: string }> }) {
  const { template } = await params
  if (!getTemplate(template)) notFound()
  return <CreateFromTemplate slug={template} />
}
