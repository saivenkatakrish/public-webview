'use client'

import { getApps, initializeApp } from 'firebase/app'
import {
  browserSessionPersistence,
  getAuth,
  initializeAuth,
  type Auth,
} from 'firebase/auth'

type StaffConfig = { mode?: string; projectId?: string; apiKey?: string }

let authPromise: Promise<Auth> | null = null

async function loadAuth(): Promise<Auth> {
  const response = await fetch('/api/staff/config', { cache: 'no-store' })
  if (!response.ok) throw new Error('config_unavailable')
  const config = (await response.json()) as StaffConfig
  if (config.mode !== 'firebase' || !config.apiKey || !config.projectId) {
    throw new Error('config_invalid')
  }

  const existing = getApps()[0]
  const app =
    existing ??
    initializeApp({
      apiKey: config.apiKey,
      projectId: config.projectId,
      authDomain: `${config.projectId}.firebaseapp.com`,
    })

  if (existing) return getAuth(app)
  // Email/password only: skip the popup/redirect resolver so no auth iframe is loaded.
  return initializeAuth(app, { persistence: browserSessionPersistence })
}

export function getStaffAuth(): Promise<Auth> {
  authPromise ??= loadAuth().catch((error) => {
    authPromise = null
    throw error
  })
  return authPromise
}
