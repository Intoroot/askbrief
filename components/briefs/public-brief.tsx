'use client'

import { useState, useSyncExternalStore } from 'react'
import { getTemplate } from '@/lib/briefs/templates'
import { submitBrief, type PublicBrief as PublicBriefData } from '@/app/actions/public'
import { BriefForm, UploadFailed } from './brief-form'

const submittedKey = (token: string) => `intoroot:submitted:${token}`
const hasSubmitted = (token: string) => {
  try {
    return localStorage.getItem(submittedKey(token)) === '1'
  } catch {
    return false
  }
}

export function PublicBrief({ token, data }: { token: string; data: PublicBriefData | null }) {
  const [justSubmitted, setJustSubmitted] = useState(false)
  const already = useSyncExternalStore(
    () => () => {},
    () => hasSubmitted(token),
    () => false,
  )

  // Demo preview: answers aren't sent anywhere.
  if (token === 'demo') {
    const t = getTemplate('logo-design')!
    return (
      <BriefForm
        brief={t.content}
        profile={{ name: 'Salma Idrissi', title: 'Brand designer' }}
        note="Demo brief. Answers aren't sent anywhere."
      />
    )
  }

  if (!data)
    return (
      <div className="px-6 py-16 text-center">
        <p className="font-medium text-gray-900">This brief isn&apos;t available</p>
        <p className="mt-1 text-sm text-gray-500">The link may be wrong, or the brief was closed. Contact the person who sent it.</p>
      </div>
    )

  if (already && !justSubmitted)
    return (
      <div className="px-6 py-16 text-center">
        <p className="font-medium text-gray-900">Already Submitted</p>
        <p className="mt-1 text-sm text-gray-500">Your brief has already been submitted successfully. No need to submit it again.</p>
      </div>
    )

  return (
    <BriefForm
      brief={{ title: data.title, description: data.description, questions: data.questions }}
      closed={data.closed}
      profile={data.profile}
      onSubmit={async (answers) => {
        const res = await submitBrief(token, answers)
        if (!res.ok) return res
        setJustSubmitted(true)
        try {
          localStorage.setItem(submittedKey(token), '1')
        } catch {}
        return res
      }}
      uploadFile={async (file) => {
        const res = await fetch(`/b/${token}/files`, { method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' } })
        const data = await res.json()
        if (!res.ok) throw new UploadFailed(`${file.name}: ${data.error}`)
        return { id: data.id, name: file.name, size: data.size }
      }}
    />
  )
}
