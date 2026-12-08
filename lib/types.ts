export type ReportStatus = 'pending_review' | 'under_review' | 'in_progress' | 'resolved'

export type IssueCategory =
  | 'roads'
  | 'sanitation'
  | 'streetlights'
  | 'drainage'
  | 'water_supply'
  | 'other'

export type VerificationStatus = 'verified' | 'needs_review' | 'not_available'

export interface GeoPoint {
  lat: number
  lng: number
  accuracyMeters?: number
}

export interface Ward {
  id: string
  name: string
}

export interface StatusEvent {
  status: ReportStatus
  at: string
  by?: string
  note?: string
}

export interface PhotoVerification {
  status: VerificationStatus
  /** Explanation as returned by the backend, shown verbatim. */
  detail?: string
}

export interface ResolutionRecord {
  note: string
  resolvedAt: string
  evidenceUrl?: string | null
}

export interface Report {
  id: string
  category: IssueCategory
  description: string
  spokenLandmark?: string | null
  location: GeoPoint | null
  ward: Ward | null
  locality?: string | null
  photoUrl?: string | null
  verification: PhotoVerification
  submittedAt: string
  status: ReportStatus
  history: StatusEvent[]
  resolution?: ResolutionRecord | null
}

export type StaffRole = 'ward_officer' | 'field_supervisor' | 'administrator'

export interface StaffProfile {
  id: string
  name: string
  email: string
  phone?: string
  role: StaffRole
  ward: Ward | null
  designation: string
}

export interface StatusUpdateInput {
  reportId: string
  nextStatus: ReportStatus
  note: string
}

export interface ReportFilters {
  q?: string
  category?: IssueCategory | 'all'
  wardId?: string | 'all'
  status?: ReportStatus | 'all'
  from?: string
  to?: string
}

export type SortKey = 'submittedAt' | 'id' | 'category' | 'ward' | 'status'
export type SortDirection = 'asc' | 'desc'
