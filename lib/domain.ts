import type {
  IssueCategory,
  Report,
  ReportFilters,
  ReportStatus,
  SortDirection,
  SortKey,
  StaffRole,
  VerificationStatus,
} from './types'

export const STATUS_ORDER: ReportStatus[] = ['pending_review', 'under_review', 'in_progress', 'resolved']

export const STATUS_LABEL: Record<ReportStatus, string> = {
  pending_review: 'Pending review',
  under_review: 'Under review',
  in_progress: 'In progress',
  resolved: 'Resolved',
}

export const CATEGORY_LABEL: Record<IssueCategory, string> = {
  roads: 'Roads & potholes',
  sanitation: 'Garbage & sanitation',
  streetlights: 'Streetlights',
  drainage: 'Drainage',
  water_supply: 'Water supply',
  other: 'Other',
}

export const CATEGORIES = Object.keys(CATEGORY_LABEL) as IssueCategory[]

export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  verified: 'Photo matches reported issue',
  needs_review: 'Needs manual review',
  not_available: 'No verification result',
}

export const ROLE_LABEL: Record<StaffRole, string> = {
  ward_officer: 'Ward Officer',
  field_supervisor: 'Field Supervisor',
  administrator: 'Administrator',
}

/** Controlled workflow: a report may only advance one stage at a time. */
export function nextAllowedStatus(status: ReportStatus): ReportStatus | null {
  const index = STATUS_ORDER.indexOf(status)
  return index >= 0 && index < STATUS_ORDER.length - 1 ? STATUS_ORDER[index + 1] : null
}

export const NOTE_MIN_LENGTH: Record<ReportStatus, number> = {
  pending_review: 0,
  under_review: 0,
  in_progress: 10,
  resolved: 20,
}

export function validateStatusNote(next: ReportStatus, note: string): string | null {
  const min = NOTE_MIN_LENGTH[next]
  const trimmed = note.trim()
  if (trimmed.length > 1000) return 'Note must be under 1000 characters.'
  if (trimmed.length < min) {
    return next === 'resolved'
      ? `Describe the work completed (at least ${min} characters).`
      : `Add a short note for the field team (at least ${min} characters).`
  }
  return null
}

export function filterReports(reports: Report[], filters: ReportFilters): Report[] {
  const q = filters.q?.trim().toLowerCase()
  const fromTime = filters.from ? new Date(`${filters.from}T00:00:00`).getTime() : null
  const toTime = filters.to ? new Date(`${filters.to}T23:59:59`).getTime() : null

  return reports.filter((r) => {
    if (filters.category && filters.category !== 'all' && r.category !== filters.category) return false
    if (filters.wardId && filters.wardId !== 'all' && r.ward?.id !== filters.wardId) return false
    if (filters.status && filters.status !== 'all' && r.status !== filters.status) return false
    const submitted = new Date(r.submittedAt).getTime()
    if (fromTime !== null && submitted < fromTime) return false
    if (toTime !== null && submitted > toTime) return false
    if (q) {
      const haystack = [r.id, r.description, r.spokenLandmark, r.locality, r.ward?.name, CATEGORY_LABEL[r.category]]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
}

export function sortReports(reports: Report[], key: SortKey, dir: SortDirection): Report[] {
  const factor = dir === 'asc' ? 1 : -1
  const value = (r: Report): string | number => {
    switch (key) {
      case 'submittedAt':
        return new Date(r.submittedAt).getTime()
      case 'id':
        return r.id
      case 'category':
        return CATEGORY_LABEL[r.category]
      case 'ward':
        return `${r.ward?.name ?? ''} ${r.locality ?? ''}`
      case 'status':
        return STATUS_ORDER.indexOf(r.status)
    }
  }
  return [...reports].sort((a, b) => {
    const va = value(a)
    const vb = value(b)
    return va < vb ? -factor : va > vb ? factor : 0
  })
}

export function countBy<T extends string>(items: Report[], pick: (r: Report) => T | null | undefined) {
  const map = new Map<T, number>()
  for (const item of items) {
    const key = pick(item)
    if (key) map.set(key, (map.get(key) ?? 0) + 1)
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1])
}

export function uniqueWards(reports: Report[]) {
  const map = new Map<string, string>()
  for (const r of reports) if (r.ward) map.set(r.ward.id, r.ward.name)
  return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
}

/** Resolution duration in hours, only when both timestamps are valid. */
export function resolutionHours(r: Report): number | null {
  if (!r.resolution?.resolvedAt) return null
  const start = new Date(r.submittedAt).getTime()
  const end = new Date(r.resolution.resolvedAt).getTime()
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null
  return (end - start) / 36e5
}

export function daysSince(iso: string, now = Date.now()) {
  return Math.floor((now - new Date(iso).getTime()) / 864e5)
}

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
const dateTimeFmt = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
})

export const formatDate = (iso: string) => dateFmt.format(new Date(iso))
export const formatDateTime = (iso: string) => dateTimeFmt.format(new Date(iso))

export function formatDuration(hours: number) {
  if (hours < 24) return `${Math.round(hours)} h`
  const days = hours / 24
  return `${days.toFixed(days < 10 ? 1 : 0)} d`
}

export function toDateKey(iso: string) {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}
