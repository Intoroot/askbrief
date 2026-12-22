'use client'

import { useSyncExternalStore } from 'react'

const subscribe = (cb: () => void) => {
  const t = setInterval(cb, 60_000)
  return () => clearInterval(t)
}
// Rounded to the minute so the snapshot is stable between renders.
const snapshot = () => Math.floor(Date.now() / 60_000) * 60_000

/** Current time in ms, updated every minute. 0 on the server. */
export function useNowMs() {
  return useSyncExternalStore(subscribe, snapshot, () => 0)
}
