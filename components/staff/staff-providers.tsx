'use client'

import { SWRConfig } from 'swr'
import { AuthProvider } from '@/components/staff/auth-provider'

export function StaffProviders({ children }: { children: React.ReactNode }) {
  return (
    <SWRConfig value={{ revalidateOnFocus: false, shouldRetryOnError: false, provider: () => new Map() }}>
      <AuthProvider>{children}</AuthProvider>
    </SWRConfig>
  )
}
