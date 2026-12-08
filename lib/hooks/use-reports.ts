'use client'

import useSWR, { useSWRConfig } from 'swr'
import { useCallback } from 'react'
import { reportsService } from '../api/reports-service'
import type { Report, StatusUpdateInput } from '../types'

export const REPORTS_KEY = 'reports'

export function useReports() {
  const { data, error, isLoading, mutate } = useSWR<Report[]>(REPORTS_KEY, () => reportsService.listReports(), {
    revalidateOnFocus: false,
  })
  return { reports: data, error: error as Error | undefined, isLoading, retry: () => mutate() }
}

export function useReport(id: string | null) {
  const { reports, error, isLoading, retry } = useReports()
  const report = id ? (reports?.find((r) => r.id === id) ?? null) : null
  return { report, error, isLoading, retry, notFound: !!id && !!reports && !report }
}

export function useStaffProfile() {
  const { data, error, isLoading } = useSWR('staff-profile', () => reportsService.getStaffProfile())
  return { profile: data, error, isLoading }
}

export function useUpdateStatus() {
  const { mutate } = useSWRConfig()
  return useCallback(
    async (input: StatusUpdateInput) => {
      const updated = await reportsService.updateStatus(input)
      await mutate<Report[]>(
        REPORTS_KEY,
        (current) => current?.map((r) => (r.id === updated.id ? updated : r)),
        { revalidate: false },
      )
      return updated
    },
    [mutate],
  )
}
