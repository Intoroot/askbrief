import type { ReadableStream as WebStream } from 'stream/web'
import { queryOne } from '@/lib/db'
import { getClientIp } from '@/lib/client-ip'
import { rateLimit } from '@/lib/rate-limit'
import { UploadError, savePending } from '@/lib/server/uploads'
import { MAX_FILE_BYTES, type Question } from '@/lib/briefs/types'

const fail = (error: string, status: number) => Response.json({ error }, { status })

/** A client uploads one file for a published brief. The body is the file itself. No auth, keyed by the brief token. */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const { ok } = rateLimit(`upload:${await getClientIp()}`, 60, 15 * 60 * 1000)
  if (!ok) return fail('Too many uploads. Try again in 15 minutes.', 429)

  const b = await queryOne<{ id: string; questions: Question[]; expires_at: Date | null }>(
    `SELECT id, questions, expires_at FROM briefs WHERE token=$1 AND status='published'`,
    [token],
  )
  if (!b || (b.expires_at && new Date(b.expires_at).getTime() < Date.now())) return fail('This brief is closed.', 404)
  if (!b.questions.some((q) => q.type === 'file')) return fail('This brief does not take files.', 400)

  const header = request.headers.get('content-length')
  const length = header === null ? null : Number(header)
  if (length !== null && length > MAX_FILE_BYTES) return fail('This file is over 10 MB.', 413)

  try {
    return Response.json(await savePending(b.id, request.body as WebStream | null, length))
  } catch (e) {
    if (e instanceof UploadError) return fail(e.message, e.status)
    console.error('[upload]', e)
    return fail('The file could not be saved.', 500)
  }
}
