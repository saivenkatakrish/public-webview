import { cn } from '@/lib/utils'
import { STATUS_LABEL } from '@/lib/domain'
import type { ReportStatus } from '@/lib/types'

const STYLES: Record<ReportStatus, { pill: string; dot: string }> = {
  pending_review: { pill: 'border-warning/30 bg-warning-soft text-warning', dot: 'bg-warning' },
  under_review: { pill: 'border-chart-2/20 bg-secondary text-foreground', dot: 'bg-chart-2' },
  in_progress: { pill: 'border-primary/30 bg-card text-primary', dot: 'border-2 border-primary bg-card' },
  resolved: { pill: 'border-primary/20 bg-success-soft text-accent-foreground', dot: 'bg-primary' },
}

export function StatusBadge({ status, className }: { status: ReportStatus; className?: string }) {
  const style = STYLES[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-medium',
        style.pill,
        className,
      )}
    >
      <span aria-hidden className={cn('size-1.5 rounded-full', style.dot)} />
      {STATUS_LABEL[status]}
    </span>
  )
}

export function StatusDot({ status }: { status: ReportStatus }) {
  return <span aria-hidden className={cn('inline-block size-2 rounded-full', STYLES[status].dot)} />
}
