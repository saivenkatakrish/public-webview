/**
 * PREVIEW FIXTURES — for visual development only.
 * These records are synthetic. Wards, localities, coordinates and photographs
 * do not describe real places or real citizen reports.
 */
import type { IssueCategory, Report, ReportStatus, StaffProfile, StatusEvent, Ward } from '../types'

export const FIXTURE_ANCHOR = new Date('2026-12-08T11:00:00+05:30').getTime()

const WARDS: Ward[] = [
  { id: 'W-A', name: 'Sample Ward A' },
  { id: 'W-B', name: 'Sample Ward B' },
  { id: 'W-C', name: 'Sample Ward C' },
  { id: 'W-D', name: 'Sample Ward D' },
]

const LOCALITIES: Record<string, string[]> = {
  'W-A': ['Market Road', 'Bus Stand Area', 'Temple Street'],
  'W-B': ['Railway Colony', 'School Lane'],
  'W-C': ['Hospital Road', 'Lake View Layout', 'Main Bazaar'],
  'W-D': ['Industrial Area', 'Ring Road Junction'],
}

const ANCHORS: Record<string, { lat: number; lng: number }> = {
  'W-A': { lat: 0.012, lng: 0.008 },
  'W-B': { lat: 0.018, lng: 0.024 },
  'W-C': { lat: 0.004, lng: 0.02 },
  'W-D': { lat: 0.026, lng: 0.006 },
}

const TEMPLATES: Record<IssueCategory, { description: string; landmark: string }[]> = {
  roads: [
    { description: 'Large pothole in the middle of the road, two-wheelers are slipping when it rains.', landmark: 'Opposite the medical store' },
    { description: 'Road surface has broken near the speed breaker and gravel is spread across the lane.', landmark: 'Near the bus shelter' },
  ],
  sanitation: [
    { description: 'Garbage has not been collected for four days and is spilling onto the footpath.', landmark: 'Behind the community hall' },
    { description: 'Open dumping near the corner, stray animals are scattering waste.', landmark: 'Next to the water tank' },
  ],
  streetlights: [
    { description: 'Three streetlights in a row are not working, the lane is completely dark after 7 pm.', landmark: 'Near the primary school gate' },
    { description: 'Streetlight is flickering and the pole wiring is exposed at the base.', landmark: 'At the tea stall corner' },
  ],
  drainage: [
    { description: 'Drain is blocked and dirty water is overflowing onto the road.', landmark: 'In front of the vegetable market' },
    { description: 'Drain cover is broken and the opening is dangerous for pedestrians.', landmark: 'Near the temple entrance' },
  ],
  water_supply: [
    { description: 'Water pipeline leaking continuously for two days, water is being wasted.', landmark: 'Near the overhead tank' },
    { description: 'No municipal water supply in our lane since Monday morning.', landmark: 'Lane beside the post office' },
  ],
  other: [{ description: 'Fallen tree branch blocking half of the road after last night’s wind.', landmark: 'Near the park entrance' }],
}

const PHOTOS: Partial<Record<IssueCategory, string>> = {
  roads: '/fixtures/pothole.png',
  sanitation: '/fixtures/garbage.png',
  streetlights: '/fixtures/streetlight.png',
  drainage: '/fixtures/drainage.png',
}

const CATEGORY_SEQUENCE: IssueCategory[] = [
  'roads', 'sanitation', 'streetlights', 'drainage', 'roads', 'water_supply', 'sanitation', 'roads',
  'drainage', 'streetlights', 'other', 'sanitation', 'roads', 'water_supply', 'drainage', 'sanitation',
]

const STATUS_SEQUENCE: ReportStatus[] = [
  'pending_review', 'pending_review', 'under_review', 'in_progress', 'resolved', 'pending_review',
  'resolved', 'under_review', 'in_progress', 'resolved', 'pending_review', 'resolved',
]

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function buildHistory(status: ReportStatus, submitted: number, rand: () => number): { history: StatusEvent[]; resolvedAt?: number } {
  const steps: ReportStatus[] = ['pending_review', 'under_review', 'in_progress', 'resolved']
  const target = steps.indexOf(status)
  const history: StatusEvent[] = [{ status: 'pending_review', at: new Date(submitted).toISOString(), by: 'Citizen app' }]
  let t = submitted
  const notes: Partial<Record<ReportStatus, string>> = {
    under_review: 'Report opened and evidence checked.',
    in_progress: 'Field team informed. Work scheduled.',
    resolved: 'Work completed and site inspected by ward staff.',
  }
  for (let i = 1; i <= target; i++) {
    t += (4 + rand() * 30) * 36e5
    if (t > FIXTURE_ANCHOR) t = FIXTURE_ANCHOR - (target - i + 1) * 6e5
    history.push({ status: steps[i], at: new Date(t).toISOString(), by: 'Preview Staff', note: notes[steps[i]] })
  }
  return { history, resolvedAt: status === 'resolved' ? t : undefined }
}

export function createPreviewReports(): Report[] {
  const rand = seeded(42)
  const reports: Report[] = []
  const count = 46
  for (let i = 0; i < count; i++) {
    const category = CATEGORY_SEQUENCE[i % CATEGORY_SEQUENCE.length]
    const ward = WARDS[Math.floor(rand() * WARDS.length)]
    const localities = LOCALITIES[ward.id]
    const locality = localities[Math.floor(rand() * localities.length)]
    const templates = TEMPLATES[category]
    const template = templates[i % templates.length]
    // Older reports are more likely to be resolved.
    const ageDays = (i / count) * 28 + rand() * 1.5
    const submitted = FIXTURE_ANCHOR - ageDays * 864e5 - rand() * 8 * 36e5
    let status = STATUS_SEQUENCE[i % STATUS_SEQUENCE.length]
    if (ageDays < 1.2) status = 'pending_review'
    const { history, resolvedAt } = buildHistory(status, submitted, rand)
    const anchor = ANCHORS[ward.id]
    const hasLocation = i % 11 !== 7
    const photo = i % 9 === 5 ? null : (PHOTOS[category] ?? null)

    reports.push({
      id: `PR-FX-${String(1046 - i).padStart(4, '0')}`,
      category,
      description: template.description,
      spokenLandmark: i % 6 === 4 ? null : template.landmark,
      location: hasLocation
        ? {
            lat: Number((anchor.lat + (rand() - 0.5) * 0.008).toFixed(6)),
            lng: Number((anchor.lng + (rand() - 0.5) * 0.008).toFixed(6)),
            accuracyMeters: Math.round(5 + rand() * 25),
          }
        : null,
      ward,
      locality,
      photoUrl: photo,
      verification: photo
        ? i % 5 === 3
          ? { status: 'needs_review', detail: 'Image content could not be confidently matched to the reported category.' }
          : { status: 'verified', detail: 'Backend check matched the photograph to the reported category.' }
        : { status: 'not_available' },
      submittedAt: new Date(submitted).toISOString(),
      status,
      history,
      resolution:
        status === 'resolved' && resolvedAt
          ? { note: 'Work completed and site inspected by ward staff.', resolvedAt: new Date(resolvedAt).toISOString(), evidenceUrl: null }
          : null,
    })
  }
  return reports
}

export const PREVIEW_STAFF: StaffProfile = {
  id: 'STAFF-FX-01',
  name: 'Preview Staff User',
  email: 'staff.preview@example.org',
  phone: '+91 00000 00000',
  role: 'ward_officer',
  ward: WARDS[0],
  designation: 'Ward Operations Officer',
}
