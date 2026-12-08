'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { onIdTokenChanged, signInWithEmailAndPassword, signOut as firebaseSignOut, type User } from 'firebase/auth'
import { useSWRConfig } from 'swr'
import { getStaffAuth } from '@/lib/firebase-client'

type AuthState =
  | { status: 'loading' }
  | { status: 'config_error' }
  | { status: 'signed_out' }
  | { status: 'signed_in'; user: User }

type AuthContextValue = {
  state: AuthState
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  retryConfig: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const STAFF_KEY_PREFIX = 'staff:'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const { mutate } = useSWRConfig()

  const clearPrivateCache = useCallback(() => {
    void mutate(
      (key) => Array.isArray(key) && typeof key[0] === 'string' && key[0].startsWith(STAFF_KEY_PREFIX),
      undefined,
      { revalidate: false },
    )
  }, [mutate])

  useEffect(() => {
    let unsubscribe: (() => void) | undefined
    let cancelled = false
    getStaffAuth()
      .then((auth) => {
        if (cancelled) return
        unsubscribe = onIdTokenChanged(auth, (user) => {
          if (user) {
            setState({ status: 'signed_in', user })
          } else {
            clearPrivateCache()
            setState({ status: 'signed_out' })
          }
        })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'config_error' })
      })
    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [attempt, clearPrivateCache])

  const signIn = useCallback(async (email: string, password: string) => {
    const auth = await getStaffAuth()
    await signInWithEmailAndPassword(auth, email, password)
  }, [])

  const signOut = useCallback(async () => {
    clearPrivateCache()
    const auth = await getStaffAuth()
    await firebaseSignOut(auth)
  }, [clearPrivateCache])

  const retryConfig = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo(() => ({ state, signIn, signOut, retryConfig }), [state, signIn, signOut, retryConfig])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useStaffAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useStaffAuth must be used inside AuthProvider')
  return ctx
}
