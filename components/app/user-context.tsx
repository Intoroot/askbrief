'use client'

import { createContext, useContext } from 'react'

const UserContext = createContext<{ email: string; local: boolean }>({ email: '', local: false })

export function UserProvider({ email, local, children }: { email: string; local: boolean; children: React.ReactNode }) {
  return <UserContext.Provider value={{ email, local }}>{children}</UserContext.Provider>
}

export const useUser = () => useContext(UserContext)
