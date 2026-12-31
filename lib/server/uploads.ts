import 'server-only'
import { randomUUID } from 'crypto'
import { createReadStream, createWriteStream } from 'fs'
import { mkdir, readdir, rename, rm, stat, statfs } from 'fs/promises'
import path from 'path'
import { Readable, Transform } from 'stream'
import { pipeline } from 'stream/promises'
import type { ReadableStream as WebStream } from 'stream/web'
import { MAX_FILE_BYTES } from '@/lib/briefs/types'

// Files wait in pending/<brief> until the client submits, then move to <workspace>/<submission>.
// The move is what links a file to a submission, so a made-up file id never reaches another workspace.
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || 'uploads')
const PENDING_MS = 24 * 60 * 60 * 1000
const MIN_FREE_BYTES = 500 * 1024 * 1024 // never fill the disk the database may also be on

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const isFileId = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

function inside(...parts: string[]): string {
  if (!parts.every((p) => p === 'pending' || isFileId(p))) throw new Error('Invalid upload path')
  return path.join(ROOT, ...parts)
}

export class UploadError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

/** Delete files that were uploaded but never submitted. */
async function removeOldPending(dir: string) {
  const names = await readdir(dir).catch(() => [] as string[])
  await Promise.all(
    names.map(async (n) => {
      const file = path.join(dir, n)
      const s = await stat(file).catch(() => null)
      if (s && Date.now() - s.mtimeMs > PENDING_MS) await rm(file, { force: true })
    }),
  )
}

/** Stream one file to disk. Returns its id and real size. */
export async function savePending(briefId: string, body: WebStream | null, expected: number | null): Promise<{ id: string; size: number }> {
  const dir = inside('pending', briefId)
  await mkdir(dir, { recursive: true, mode: 0o700 })
  await removeOldPending(dir)
  const disk = await statfs(dir)
  if (disk.bavail * disk.bsize < MIN_FREE_BYTES) throw new UploadError('The server is out of space.', 507)

  const id = randomUUID()
  const file = inside('pending', briefId, id)
  let size = 0
  const limit = new Transform({
    transform(chunk: Buffer, _enc, done) {
      size += chunk.length
      done(size > MAX_FILE_BYTES ? new UploadError('This file is over 10 MB.', 413) : null, chunk)
    },
  })
  try {
    await pipeline(body ? Readable.fromWeb(body) : Readable.from([]), limit, createWriteStream(file, { flags: 'wx', mode: 0o600 }))
    if (expected !== null && expected !== size) throw new UploadError('The upload was cut off.', 400)
  } catch (e) {
    await rm(file, { force: true })
    throw e
  }
  return { id, size }
}

/** Real size of a waiting file, or null if it is gone. */
export async function pendingSize(briefId: string, id: string): Promise<number | null> {
  return (await stat(inside('pending', briefId, id)).catch(() => null))?.size ?? null
}

/** Move waiting files to a submission. Call the returned function to put them back. */
export async function claimPending(briefId: string, ws: string, submissionId: string, ids: string[]): Promise<() => Promise<void>> {
  const moved: string[] = []
  const undo = async () => {
    for (const id of moved) await rename(inside(ws, submissionId, id), inside('pending', briefId, id)).catch(() => {})
    await rm(inside(ws, submissionId), { recursive: true, force: true })
  }
  if (!ids.length) return async () => {}
  try {
    await mkdir(inside(ws, submissionId), { recursive: true, mode: 0o700 })
    for (const id of ids) {
      await rename(inside('pending', briefId, id), inside(ws, submissionId, id))
      moved.push(id)
    }
  } catch (e) {
    await undo()
    throw e
  }
  return undo
}

/** Open a submitted file, or null if it is missing. */
export async function openUpload(ws: string, submissionId: string, id: string): Promise<{ stream: WebStream; size: number } | null> {
  const file = inside(ws, submissionId, id)
  const s = await stat(file).catch(() => null)
  if (!s?.isFile()) return null
  return { stream: Readable.toWeb(createReadStream(file)) as WebStream, size: s.size }
}

/** Delete every file of a workspace, including ones waiting on its briefs. */
export async function deleteWorkspaceUploads(ws: string, briefIds: string[]): Promise<void> {
  await rm(inside(ws), { recursive: true, force: true })
  for (const id of briefIds) await rm(inside('pending', id), { recursive: true, force: true })
}
