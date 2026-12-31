import { queryOne } from '@/lib/db'
import { getWorkspaceId } from '@/lib/server/workspace'
import { isFileId, openUpload } from '@/lib/server/uploads'
import type { AnswerValue, StoredFile } from '@/lib/store/db'

/** Download a client's file. Only for members of the workspace that received it. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await params
  const missing = () => new Response('File not found', { status: 404 })
  const ws = await getWorkspaceId()
  if (!ws) return new Response('Sign in to download this file', { status: 401 })
  if (!isFileId(id) || !isFileId(file)) return missing()

  const s = await queryOne<{ answers: Record<string, AnswerValue> }>('SELECT answers FROM submissions WHERE id=$1 AND workspace_id=$2', [id, ws])
  const entry = Object.values(s?.answers ?? {})
    .flatMap((a) => (Array.isArray(a) ? (a as (string | StoredFile)[]) : []))
    .find((f): f is StoredFile => typeof f === 'object' && f !== null && f.id === file)
  const upload = entry && (await openUpload(ws, id, file))
  if (!upload) return missing()

  // Always a download, never opened as a page: the file comes from a stranger.
  const name = encodeURIComponent(entry.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
  return new Response(upload.stream as unknown as ReadableStream, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(upload.size),
      'Content-Disposition': `attachment; filename*=UTF-8''${name}`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  })
}
