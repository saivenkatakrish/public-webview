import type { Metadata } from 'next'
import { IssueManagementView } from '@/components/issues/issue-management-view'

export const metadata: Metadata = { title: 'Issue Management' }

export default function IssuesPage() {
  return <IssueManagementView />
}
