import type { Metadata } from 'next'
import { ResolutionView } from '@/components/resolution/resolution-view'

export const metadata: Metadata = { title: 'Resolution Tracking' }

export default function ResolutionPage() {
  return <ResolutionView />
}
