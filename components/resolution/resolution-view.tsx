'use client'

import { useMemo } from 'react'
import { Check, ImageOff } from 'lucide-react'
import { Panel } from '@/components/panel'
import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { ReportDrawer } from '@/components/reports/report-drawer'
import { useReports } from '@/lib/hooks/use-reports'
import { useQueryState } from '@/lib/hooks/use-query-state'
import { resolutionStats, statusCounts } from '@/lib/analytics'
import { CATEGORY_LABEL, STATUS_LABEL, STATUS_ORDER, formatDateTime, formatDuration, resolutionHours } from '@/lib/domain'
import type { Report, ReportStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export function ResolutionView() {
  const { reports, error, isLoading, retry } = useReports()
  const { get, set } = useQueryState()
  const stage = get('stage', 'all') as ReportStatus | 'all'
  const openId = get('report') || null

  const counts = reports ? statusCounts(reports) : null
  const stats = reports ? resolutionStats(reports) : null
  const list = useMemo(
    () =>
      (reports ?? [])
        .filter((r) => stage === 'all' || r.status === stage)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [reports, stage],
  )

  if (error) return <Panel><ErrorState message={error.message} onRetry={retry} /></Panel>

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Workflow stages" className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border lg:grid-cols-4">
        {STATUS_ORDER.map((s, i) => (
          <button
            key={s}
            type="button"
            aria-pressed={stage === s}
            onClick={() => set({ stage: stage === s ? null : s })}
            className={cn(
              'flex flex-col gap-1 bg-card px-4 py-4 text-left transition-colors hover:bg-muted/50',
              stage === s && 'bg-accent text-accent-foreground hover:bg-accent',
            )}
          >
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Stage {i + 1}</span>
            <span className="text-sm font-medium">{STATUS_LABEL[s]}</span>
            <span className="font-mono text-2xl tabular-nums">{counts?.[s] ?? '—'}</span>
          </button>
        ))}
      </section>

      <Panel bodyClassName="flex flex-wrap gap-x-10 gap-y-3 px-4 py-3 text-sm">
        <span>
          <span className="text-muted-foreground">Median time to resolve </span>
          <span className="font-mono">{stats?.median != null ? formatDuration(stats.median) : '—'}</span>
        </span>
        <span>
          <span className="text-muted-foreground">Average </span>
          <span className="font-mono">{stats?.mean != null ? formatDuration(stats.mean) : '—'}</span>
        </span>
        <span className="text-muted-foreground">
          Based on {stats?.count ?? 0} resolved report{stats?.count === 1 ? '' : 's'} with valid timestamps
        </span>
      </Panel>

      <Panel
        title={stage === 'all' ? 'All reports' : STATUS_LABEL[stage]}
        description="Progress through the four-stage workflow"
      >
        {isLoading ? (
          <LoadingRows rows={8} />
        ) : list.length === 0 ? (
          <EmptyState title="No reports at this stage" />
        ) : (
          <ul className="divide-y divide-border">
            {list.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => set({ report: r.id })}
                  className="grid w-full gap-4 px-4 py-4 text-left hover:bg-muted/50 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]"
                >
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-mono text-xs text-muted-foreground">{r.id}</span>
                    <span className="text-sm font-medium">{CATEGORY_LABEL[r.category]}</span>
                    <span className="truncate text-xs text-muted-foreground">{r.ward?.name ?? 'Unassigned'} · {r.locality ?? '—'}</span>
                  </span>
                  <span className="flex min-w-0 flex-col gap-3">
                    <Stepper report={r} />
                    {r.status === 'resolved' && <ResolutionSummary report={r} />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ReportDrawer reportId={openId} onClose={() => set({ report: null })} />
    </div>
  )
}

function Stepper({ report }: { report: Report }) {
  const current = STATUS_ORDER.indexOf(report.status)
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label={`Workflow progress: ${STATUS_LABEL[report.status]}`}>
      {STATUS_ORDER.map((s, i) => {
        const event = report.history.find((h) => h.status === s)
        const done = Boolean(event) || i === current
        return (
          <li key={s} className="flex min-w-0 flex-col gap-1.5" aria-current={i === current ? 'step' : undefined}>
            <span className={cn('h-1 rounded-full', done ? 'bg-primary' : 'bg-muted')} aria-hidden />
            <span className={cn('flex items-center gap-1 truncate text-xs', done ? 'text-foreground' : 'text-muted-foreground')}>
              {done && i < current && <Check aria-hidden className="size-3 shrink-0 text-primary" />}
              {STATUS_LABEL[s]}
            </span>
            <span className="hidden truncate font-mono text-[10px] text-muted-foreground sm:block">
              {event ? formatDateTime(event.at) : '—'}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function ResolutionSummary({ report }: { report: Report }) {
  const hours = resolutionHours(report)
  return (
    <span className="flex flex-col gap-2 rounded-md border border-border bg-muted/50 p-3 sm:flex-row sm:gap-4">
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-xs font-medium text-muted-foreground">
          Resolution note{hours != null && <> · resolved in {formatDuration(hours)}</>}
        </span>
        <span className="line-clamp-2 text-sm leading-relaxed">{report.resolution?.note || 'No note recorded.'}</span>
      </span>
      {report.resolution?.evidenceUrl ? (
        <img src={report.resolution.evidenceUrl} alt={`Completion evidence for ${report.id}`} className="size-16 shrink-0 rounded-sm object-cover" />
      ) : (
        <span className="flex shrink-0 items-center gap-1.5 self-start text-xs text-muted-foreground">
          <ImageOff aria-hidden className="size-3.5" /> No completion photo
        </span>
      )}
    </span>
  )
}
