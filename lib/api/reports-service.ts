import { getStaffAuth } from '../firebase-client'
import { CATEGORIES, isSafeReportId, isStatusKey } from '../domain'
import type { GeoPoint, IssueCategory, Report, ReportStatus, StaffProfile, StatusUpdateInput } from '../types'

export class DataSourceError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message)
    this.name = 'DataSourceError'
  }
}

const statuses: Record<string, ReportStatus> = {
  submitted: 'pending_review',
  under_review: 'under_review',
  in_progress: 'in_progress',
  resolved: 'resolved',
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function isoDate(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
}

function readLocation(value: unknown): GeoPoint | null {
  if (!value || typeof value !== 'object') return null
  const { latitude, longitude, accuracyMeters } = value as Record<string, unknown>
  if (typeof latitude !== 'number' || !Number.isFinite(latitude) || Math.abs(latitude) > 90
      || typeof longitude !== 'number' || !Number.isFinite(longitude) || Math.abs(longitude) > 180) return null
  return {
    lat: latitude,
    lng: longitude,
    accuracyMeters: typeof accuracyMeters === 'number' && Number.isFinite(accuracyMeters)
      ? accuracyMeters
      : undefined,
  }
}

function readReport(value: unknown): Report | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  const submittedAt = isoDate(row.reportedAt)
  if (!isSafeReportId(row.id) || !submittedAt) return null
  const category = text(row.category) as IssueCategory
  const status = isStatusKey(row.workflowStatus) ? statuses[row.workflowStatus] : 'pending_review'
  const ward = text(row.ward)
  const statusUpdatedAt = isoDate(row.statusUpdatedAt)
  return {
    id: row.id,
    category: CATEGORIES.includes(category) ? category : 'other',
    description: text(row.description),
    spokenLandmark: text(row.landmark) || null,
    location: readLocation(row.gps),
    ward: ward ? { id: ward, name: ward } : null,
    locality: null,
    submittedAt,
    status,
    statusUpdatedAt,
    history: [
      { status: 'pending_review', at: submittedAt },
      ...(statusUpdatedAt ? [{ status, at: statusUpdatedAt }] : []),
    ],
    resolution: status === 'resolved' && statusUpdatedAt
      ? { resolvedAt: statusUpdatedAt, note: '' }
      : null,
  }
}
async function staffRequest(path: string, init: RequestInit = {}) {
  const auth = await getStaffAuth()
  const user = auth.currentUser
  if (!user) throw new DataSourceError('Please sign in again.', 401)

  const headers = new Headers(init.headers)
  headers.set('Authorization', 'Bearer ' + await user.getIdToken())
  const response = await fetch(path, { ...init, headers, cache: 'no-store' })
  if (!response.ok) {
    const message = response.status === 403
      ? 'This account does not have staff access.'
      : response.status === 401
        ? 'Please sign in again.'
        : response.status === 404
          ? 'This item is no longer available.'
          : 'The reporting service could not complete this request. Try again.'
    if (response.status === 401 || response.status === 403) {
      window.dispatchEvent(new CustomEvent('public-report:access-denied', {
        detail: { uid: user.uid, status: response.status },
      }))
    }
    throw new DataSourceError(message, response.status)
  }
  return response
}

export interface ReportsDataSource {
  listReports(): Promise<Report[]>
  updateStatus(input: StatusUpdateInput): Promise<{ status: ReportStatus; statusUpdatedAt: string | null }>
  fetchPhoto(id: string): Promise<Blob>
  getStaffProfile(): Promise<StaffProfile>
}

export const reportsService: ReportsDataSource = {
  async listReports() {
    const response = await staffRequest('/api/reports')
    const payload: unknown = await response.json()
    if (!payload || typeof payload !== 'object' || !('reports' in payload) || !Array.isArray(payload.reports)) {
      throw new DataSourceError('The reporting service returned an invalid queue.', 502)
    }
    return payload.reports.map(readReport).filter((report): report is Report => report !== null)
  },

  async updateStatus({ reportId, nextStatus }) {
    const response = await staffRequest('/api/staff/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: reportId,
        status: nextStatus === 'pending_review' ? 'submitted' : nextStatus,
      }),
    })
    const row = await response.json() as Record<string, unknown>
    if (row.id !== reportId || !isStatusKey(row.status)) {
      throw new DataSourceError('The service did not confirm this update. Refresh the queue and check the report.', 502)
    }
    return { status: statuses[row.status], statusUpdatedAt: isoDate(row.statusUpdatedAt) }
  },

  async fetchPhoto(id) {
    if (!isSafeReportId(id)) throw new DataSourceError('Invalid report ID.', 400)
    const response = await staffRequest('/api/reports/' + encodeURIComponent(id) + '/photo')
    if (!response.headers.get('content-type')?.startsWith('image/jpeg')) {
      throw new DataSourceError('The service did not return a photograph.', 502)
    }
    return response.blob()
  },

  async getStaffProfile() {
    const { currentUser: user } = await getStaffAuth()
    if (!user) throw new DataSourceError('Please sign in again.', 401)
    return {
      name: user.displayName || 'Staff account',
      email: user.email || '',
    }
  },
}
