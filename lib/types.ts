export type ReportStatus = 'pending_review' | 'under_review' | 'in_progress' | 'resolved'

export type IssueCategory =
  | 'pothole'
  | 'drainage'
  | 'streetlight'
  | 'garbage'
  | 'road_damage'
  | 'sewage'
  | 'water_leak'
  | 'public_toilet'
  | 'standing_water'
  | 'park'
  | 'animal_hazard'
  | 'obstruction'
  | 'other'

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
  submittedAt: string
  statusUpdatedAt: string | null
  status: ReportStatus
  history: StatusEvent[]
  resolution?: ResolutionRecord | null
}

export interface StaffProfile {
  name: string
  email: string
}

export interface StatusUpdateInput {
  reportId: string
  nextStatus: ReportStatus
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
