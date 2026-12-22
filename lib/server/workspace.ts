import 'server-only'
import { queryOne, tx } from '@/lib/db'
import { getSession } from '@/lib/session'

/** The current user's workspace id and role, creating a default workspace on first use. */
export async function getWorkspaceId(): Promise<string | null> {
  const session = await getSession()
  if (!session) return null
  const user = await queryOne<{ password_changed_at: Date }>('SELECT password_changed_at FROM users WHERE id = $1', [session.userId])
  if (!user) return null
  if (session.iat && user.password_changed_at && session.iat < Math.floor(user.password_changed_at.getTime() / 1000)) {
    return null
  }
  const membership = await queryOne<{ workspace_id: string; role: string }>(
    `SELECT wm.workspace_id, wm.role FROM workspace_members wm
     JOIN workspaces w ON w.id = wm.workspace_id
     WHERE wm.user_id = $1 ORDER BY w.created_at ASC LIMIT 1`,
    [session.userId],
  )
  if (membership) return membership.workspace_id
  return createDefaultWorkspace(session.userId)
}

export type WorkspaceRole = 'owner' | 'admin' | 'member'

/** Require the current user's workspace id, throwing if unauthenticated. */
export async function requireWorkspaceId(): Promise<string> {
  const id = await getWorkspaceId()
  if (!id) throw new Error('Not authenticated')
  return id
}

/** The current user's role in their workspace. Use for future RBAC checks. */
export async function getWorkspaceRole(wsId: string, userId: string): Promise<WorkspaceRole | null> {
  const row = await queryOne<{ role: string }>('SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2', [wsId, userId])
  return (row?.role as WorkspaceRole) ?? null
}

/** Create a workspace + its profile/email_prefs rows for a user. Returns the workspace id. */
export async function createDefaultWorkspace(userId: string, name = 'My workspace'): Promise<string> {
  return tx(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', [userId])
    const existing = await c.query<{ id: string }>(
      `SELECT wm.workspace_id AS id FROM workspace_members wm
       JOIN workspaces w ON w.id = wm.workspace_id
       WHERE wm.user_id = $1 ORDER BY w.created_at ASC LIMIT 1`, [userId])
    if (existing.rows[0]) return existing.rows[0].id
    const ws = await c.query<{ id: string }>('INSERT INTO workspaces (owner_id, name) VALUES ($1, $2) RETURNING id', [userId, name])
    const id = ws.rows[0].id
    await c.query('INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [id, userId, 'owner'])
    await c.query('INSERT INTO profiles (workspace_id) VALUES ($1) ON CONFLICT DO NOTHING', [id])
    await c.query('INSERT INTO email_prefs (workspace_id) VALUES ($1) ON CONFLICT DO NOTHING', [id])
    return id
  })
}

/** Resolve the workspace that owns a brief/review public token (used by unauthenticated pages). */
export async function workspaceIdForBriefToken(token: string): Promise<string | null> {
  const row = await queryOne<{ workspace_id: string }>('SELECT workspace_id FROM briefs WHERE token = $1', [token])
  return row?.workspace_id ?? null
}
