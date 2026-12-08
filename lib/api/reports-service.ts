import { nextAllowedStatus, validateStatusNote } from '../domain'
import type { Report, StaffProfile, StatusUpdateInput } from '../types'
import { createPreviewReports, PREVIEW_STAFF } from './preview-fixtures'

/**
 * Central data access contract. Every component reads through this interface,
 * so the Firebase-backed Python backend can be connected in Phase 2 by adding
 * a new implementation without touching UI code.
 */
export interface ReportsDataSource {
  readonly mode: 'preview' | 'live'
  listReports(): Promise<Report[]>
  getReport(id: string): Promise<Report | null>
  updateStatus(input: StatusUpdateInput): Promise<Report>
  getStaffProfile(): Promise<StaffProfile>
}

export class DataSourceError extends Error {}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** In-memory preview source. Changes last only for the current browser session. */
function createPreviewSource(): ReportsDataSource {
  let reports = createPreviewReports()
  return {
    mode: 'preview',
    async listReports() {
      await delay(350)
      return structuredClone(reports)
    },
    async getReport(id) {
      await delay(200)
      const found = reports.find((r) => r.id === id)
      return found ? structuredClone(found) : null
    },
    async updateStatus({ reportId, nextStatus, note }) {
      await delay(500)
      const report = reports.find((r) => r.id === reportId)
      if (!report) throw new DataSourceError('Report not found.')
      if (nextAllowedStatus(report.status) !== nextStatus) {
        throw new DataSourceError('This status change is not allowed from the current stage.')
      }
      const noteError = validateStatusNote(nextStatus, note)
      if (noteError) throw new DataSourceError(noteError)

      const at = new Date().toISOString()
      const updated: Report = {
        ...report,
        status: nextStatus,
        history: [...report.history, { status: nextStatus, at, by: PREVIEW_STAFF.name, note: note.trim() || undefined }],
        resolution: nextStatus === 'resolved' ? { note: note.trim(), resolvedAt: at, evidenceUrl: null } : report.resolution,
      }
      reports = reports.map((r) => (r.id === reportId ? updated : r))
      return structuredClone(updated)
    },
    async getStaffProfile() {
      await delay(150)
      return structuredClone(PREVIEW_STAFF)
    },
  }
}

// Phase 2: replace with the backend-backed implementation once its API contract is confirmed.
export const reportsService: ReportsDataSource = createPreviewSource()

export const DATA_SOURCE_LABEL = reportsService.mode === 'preview' ? 'Preview fixtures' : 'Live backend'
