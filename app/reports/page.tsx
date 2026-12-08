import type { Metadata } from 'next'
import { LiveReportsView } from '@/components/reports/live-reports-view'

export const metadata: Metadata = { title: 'Live Reports' }

export default function ReportsPage() {
  return <LiveReportsView />
}
