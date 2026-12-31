'use client'

import { useSyncExternalStore } from 'react'

// The address clients use, saved in this browser. Needed when you work on localhost and share through a tunnel.
const KEY = 'askbrief:public-url'
const listeners = new Set<() => void>()

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

const onLocalhost = () => ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)

/** Clean up a pasted address. Returns null if it is not a public https address. */
export function parsePublicUrl(input: string): string | null {
  try {
    const url = new URL(/^[a-z]+:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`)
    return url.protocol === 'https:' && url.hostname.includes('.') ? url.origin : null
  } catch {
    return null
  }
}

export function savePublicUrl(url: string) {
  if (url) localStorage.setItem(KEY, url)
  else localStorage.removeItem(KEY)
  listeners.forEach((l) => l())
}

export const usePublicUrl = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    read,
    () => '',
  )

/** Full link to a brief or review for a client. */
export function clientLink(path: string): string {
  if (typeof window === 'undefined') return path
  return `${(onLocalhost() && read()) || window.location.origin}${path}`
}

/** True when a copied link would only open on this computer. */
export const linkIsLocalOnly = () => onLocalhost() && !read()
export const LOCAL_LINK_NOTE = 'Link copied, but it only opens on this computer. Add your public address in Settings.'
