'use client'

/**
 * TEMPORARY LOCAL TEAM STORE (UI phase only).
 *
 * Workspace team members, invites and share preferences live in this browser's
 * localStorage so the Team and Share screens can be tried before the database
 * exists. Replaced by server actions + Supabase (with RLS) in a later phase.
 */

import { useSyncExternalStore } from 'react'

export type TeamRole = 'Admin' | 'Member'
export const TEAM_ROLES: TeamRole[] = ['Admin', 'Member']

export type MemberStatus = 'active' | 'invited' | 'inactive'

export type TeamMember = {
  id: string
  name: string
  email: string
  role: TeamRole
  status: MemberStatus
  createdAt: string
}

export type SharePrefs = {
  linkAccess: 'view' | 'edit'
  showOnProfile: boolean
  allowInvites: boolean
}

export type TeamState = {
  members: TeamMember[]
  share: SharePrefs
}

const KEY = 'intoroot:team'

const empty = (): TeamState => ({
  members: [],
  share: { linkAccess: 'view', showOnProfile: true, allowInvites: true },
})

const listeners = new Set<() => void>()
let cacheRaw: string | null | undefined
let cacheState: TeamState = empty()
const SERVER_STATE = empty()

function readState(): TeamState {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
  } catch {
    raw = null
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw
    try {
      const parsed = raw ? (JSON.parse(raw) as Partial<TeamState>) : {}
      cacheState = { ...empty(), ...parsed, share: { ...empty().share, ...parsed.share } }
    } catch {
      cacheState = empty()
    }
  }
  return cacheState
}

function writeState(state: TeamState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Storage blocked or full; the change is lost on reload, acceptable in the UI phase.
  }
  cacheRaw = undefined
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener('storage', cb)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', cb)
  }
}

function update(fn: (state: TeamState) => void) {
  const state = structuredClone(readState())
  fn(state)
  writeState(state)
}

export function useTeam(): TeamState {
  return useSyncExternalStore(subscribe, readState, () => SERVER_STATE)
}

const uid = () => crypto.randomUUID()

/** Invite by email. No-op for a blank or already-present address. Returns the new member, or null. */
export function inviteMember(email: string, role: TeamRole = 'Member'): TeamMember | null {
  const clean = email.trim().toLowerCase()
  if (!clean || !clean.includes('@')) return null
  const state = readState()
  if (state.members.some((m) => m.email.toLowerCase() === clean)) return null
  const member: TeamMember = {
    id: uid(),
    name: clean.split('@')[0].replace(/[._-]+/g, ' '),
    email: clean,
    role,
    status: 'invited',
    createdAt: new Date().toISOString(),
  }
  update((s) => {
    s.members.unshift(member)
  })
  return member
}

export function setMemberRole(id: string, role: TeamRole) {
  update((s) => {
    const m = s.members.find((x) => x.id === id)
    if (m) m.role = role
  })
}

export function setMemberStatus(id: string, status: MemberStatus) {
  update((s) => {
    const m = s.members.find((x) => x.id === id)
    if (m) m.status = status
  })
}

export function updateMember(id: string, patch: Partial<Pick<TeamMember, 'name' | 'email' | 'role'>>) {
  update((s) => {
    const m = s.members.find((x) => x.id === id)
    if (m) Object.assign(m, patch)
  })
}

export function removeMember(id: string) {
  update((s) => {
    s.members = s.members.filter((m) => m.id !== id)
  })
}

export function saveSharePrefs(patch: Partial<SharePrefs>) {
  update((s) => {
    s.share = { ...s.share, ...patch }
  })
}
