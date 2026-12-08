import { FIXTURE_ANCHOR } from './api/preview-fixtures'
import { reportsService } from './api/reports-service'
import { CATEGORY_LABEL, countBy, resolutionHours, toDateKey } from './domain'
import type { IssueCategory, Report, ReportStatus } from './types'

/** Fixtures are anchored to a fixed date so trends stay meaningful; live data uses the current time. */
export function referenceNow() {
  return reportsService.mode === 'preview' ? FIXTURE_ANCHOR : Date.now()
}

export function statusCounts(reports: Report[]): Record<ReportStatus, number> {
  const counts: Record<ReportStatus, number> = { pending_review: 0, under_review: 0, in_progress: 0, resolved: 0 }
  for (const r of reports) counts[r.status]++
  return counts
}

const dayLabel = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' })

export function dailySeries(reports: Report[], days: number, end = referenceNow()) {
  const submitted = new Map<string, number>()
  const resolved = new Map<string, number>()
  for (const r of reports) {
    const k = toDateKey(r.submittedAt)
    submitted.set(k, (submitted.get(k) ?? 0) + 1)
    if (r.status === 'resolved') resolved.set(k, (resolved.get(k) ?? 0) + 1)
  }
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(end - (days - 1 - i) * 864e5)
    const key = toDateKey(date.toISOString())
    return { key, label: dayLabel.format(date), value: submitted.get(key) ?? 0, secondary: resolved.get(key) ?? 0 }
  })
}

export function weeklySeries(reports: Report[], weeks: number, end = referenceNow()) {
  return Array.from({ length: weeks }, (_, i) => {
    const weekEnd = end - (weeks - 1 - i) * 7 * 864e5
    const weekStart = weekEnd - 7 * 864e5
    const inWeek = reports.filter((r) => {
      const t = new Date(r.submittedAt).getTime()
      return t > weekStart && t <= weekEnd
    })
    return {
      key: String(i),
      label: `w/e ${dayLabel.format(new Date(weekEnd))}`,
      value: inWeek.length,
      secondary: inWeek.filter((r) => r.status === 'resolved').length,
    }
  })
}

export function categoryBars(reports: Report[]) {
  return countBy(reports, (r) => r.category).map(([cat, value]) => ({ label: CATEGORY_LABEL[cat as IssueCategory], value }))
}

export function wardBars(reports: Report[]) {
  return countBy(reports, (r) => r.ward?.name).map(([label, value]) => ({ label, value }))
}

export function median(values: number[]) {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export function resolutionStats(reports: Report[]) {
  const durations = reports.map(resolutionHours).filter((h): h is number => h !== null)
  return {
    count: durations.length,
    median: median(durations),
    mean: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
  }
}

/** Reports that need staff attention: unreviewed for more than 2 days, or flagged by photo verification. */
export function attentionReports(reports: Report[], now = referenceNow()) {
  return reports
    .filter(
      (r) =>
        r.status !== 'resolved' &&
        ((r.status === 'pending_review' && now - new Date(r.submittedAt).getTime() > 2 * 864e5) ||
          r.verification.status === 'needs_review'),
    )
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
}
