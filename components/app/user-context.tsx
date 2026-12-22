'use client'

import { createContext, useContext } from 'react'

const UserContext = createContext<{ email: string }>({ email: '' })

export function UserProvider({ email, children }: { email: string; children: React.ReactNode }) {
  return <UserContext.Provider value={{ email }}>{children}</UserContext.Provider>
}

export const useUser = () => useContext(UserContext)
