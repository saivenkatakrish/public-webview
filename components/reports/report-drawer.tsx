'use client'

import Link from 'next/link'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useReport } from '@/lib/hooks/use-reports'
import { EmptyState, LoadingRows } from '@/components/states'
import { ReportDetail } from './report-detail'

export function ReportDrawer({ reportId, onClose }: { reportId: string | null; onClose: () => void }) {
  const { report, isLoading, notFound } = useReport(reportId)

  return (
    <Sheet open={!!reportId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle>Report inspection</SheetTitle>
          <SheetDescription>Evidence, location and workflow for a single citizen report.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {isLoading && <LoadingRows rows={8} className="p-0" />}
          {notFound && <EmptyState title="Report not found" description={`No report with ID ${reportId} exists.`} />}
          {report && <ReportDetail report={report} />}
        </div>
        {report && (
          <div className="border-t border-border px-5 py-3">
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/issues?id=${report.id}`} />}>
              <ExternalLink className="size-3.5" />
              Open in Issue Management
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
