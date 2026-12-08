'use client'

import { useCallback } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { STAFF_KEY_PREFIX, useStaffAuth } from '@/components/staff/auth-provider'
import { reportsService } from '../api/reports-service'
import type { Report, StatusUpdateInput } from '../types'

function keyFor(resource: string, uid: string) {
  return [STAFF_KEY_PREFIX + resource, uid] as const
}

export function useReports() {
  const { state } = useStaffAuth()
  const key = state.status === 'signed_in' ? keyFor('reports', state.user.uid) : null
  const { data, error, isLoading, isValidating, mutate } = useSWR<Report[]>(key, reportsService.listReports, {
    refreshInterval: 15_000,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
    revalidateOnFocus: true,
  })
  return { reports: data, error: error as Error | undefined, isLoading, isValidating, retry: () => mutate() }
}

export function useReport(id: string | null) {
  const { reports, error, isLoading, retry } = useReports()
  const report = reports?.find((item) => item.id === id) ?? null
  return { report, error, isLoading, retry, notFound: !!id && !!reports && !report }
}

export function useStaffProfile() {
  const { state } = useStaffAuth()
  const key = state.status === 'signed_in' ? keyFor('profile', state.user.uid) : null
  const { data, error, isLoading } = useSWR(key, reportsService.getStaffProfile)
  return { profile: data, error, isLoading }
}

export function useUpdateStatus() {
  const { state } = useStaffAuth()
  const { mutate } = useSWRConfig()
  const uid = state.status === 'signed_in' ? state.user.uid : null

  return useCallback(async (input: StatusUpdateInput) => {
    if (!uid) throw new Error('Please sign in again.')
    const saved = await reportsService.updateStatus(input)
    const key = keyFor('reports', uid)
    await mutate<Report[]>(
      key,
      (current) => current?.map((report) => report.id === input.reportId ? {
        ...report,
        ...saved,
        resolution: saved.status === 'resolved' && saved.statusUpdatedAt
          ? { resolvedAt: saved.statusUpdatedAt, note: '' }
          : null,
      } : report),
      { revalidate: false },
    )
    void mutate(key).catch(() => undefined)
    return saved
  }, [mutate, uid])
}
