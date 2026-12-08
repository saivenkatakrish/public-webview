import type { Metadata } from 'next'
import { WardIntelligenceView } from '@/components/wards/ward-intelligence-view'

export const metadata: Metadata = { title: 'Ward Intelligence' }

export default function WardsPage() {
  return <WardIntelligenceView />
}
