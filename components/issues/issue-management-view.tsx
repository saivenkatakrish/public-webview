'use client'

import { useMemo } from 'react'
import { ArrowLeft, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/panel'
import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { ReportDetail } from '@/components/reports/report-detail'
import { StatusBadge } from '@/components/reports/status-badge'
import { useReports } from '@/lib/hooks/use-reports'
import { useQueryState } from '@/lib/hooks/use-query-state'
import { statusCounts } from '@/lib/analytics'
import { CATEGORY_LABEL, STATUS_LABEL, STATUS_ORDER, formatDate } from '@/lib/domain'
import type { ReportStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

type QueueFilter = 'open' | ReportStatus

const PLANNED = [
  { title: 'Duplicate detection', body: 'Group reports describing the same problem at the same location.' },
  { title: 'Priority recommendations', body: 'Suggested urgency based on category, age and repeat reports.' },
  { title: 'Team assignment', body: 'Route issues to field teams and track who owns the work.' },
]

export function IssueManagementView() {
  const { reports, error, isLoading, retry } = useReports()
  const { get, set } = useQueryState()
  const queue = get('queue', 'open') as QueueFilter
  const selectedId = get('id') || null

  const counts = reports ? statusCounts(reports) : null
  const list = useMemo(
    () =>
      (reports ?? [])
        .filter((r) => (queue === 'open' ? r.status !== 'resolved' : r.status === queue))
        .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)),
    [reports, queue],
  )
  const selected = reports?.find((r) => r.id === selectedId) ?? null

  if (error) return <Panel><ErrorState message={error.message} onRetry={retry} /></Panel>

  const tabs: { value: QueueFilter; label: string; count?: number }[] = [
    { value: 'open', label: 'All open', count: counts ? counts.pending_review + counts.under_review + counts.in_progress : undefined },
    ...STATUS_ORDER.map((s) => ({ value: s, label: STATUS_LABEL[s], count: counts?.[s] })),
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <Panel
          className={cn('lg:sticky lg:top-20 lg:max-h-[calc(100dvh-7rem)]', selected && 'hidden lg:flex')}
          title="Review queue"
          description="Oldest first"
          bodyClassName="flex min-h-0 flex-col"
        >
          <div role="tablist" aria-label="Queue filter" className="flex gap-1 overflow-x-auto border-b border-border px-3 py-2">
            {tabs.map((t) => (
              <button
                key={t.value}
                role="tab"
                type="button"
                aria-selected={queue === t.value}
                onClick={() => set({ queue: t.value === 'open' ? null : t.value })}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-sm px-2 py-1 text-xs font-medium transition-colors',
                  queue === t.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {t.label}
                <span className="font-mono opacity-80">{t.count ?? '·'}</span>
              </button>
            ))}
          </div>
          {isLoading ? (
            <LoadingRows rows={8} />
          ) : list.length === 0 ? (
            <EmptyState title="Queue is empty" description="No reports at this stage." />
          ) : (
            <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
              {list.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => set({ id: r.id })}
                    aria-current={selectedId === r.id}
                    className={cn(
                      'flex w-full flex-col gap-1 border-l-2 border-transparent px-4 py-3 text-left transition-colors hover:bg-muted/50',
                      selectedId === r.id && 'border-primary bg-accent/60',
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{r.id}</span>
                      <StatusBadge status={r.status} />
                    </span>
                    <span className="text-sm font-medium">{CATEGORY_LABEL[r.category]}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {r.ward?.name ?? 'Unassigned'} · {r.locality ?? '—'} · {formatDate(r.submittedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className={cn(!selected && 'hidden lg:flex')} bodyClassName="p-5">
          {selected ? (
            <div className="flex flex-col gap-4">
              <Button variant="ghost" size="sm" className="self-start lg:hidden" onClick={() => set({ id: null })}>
                <ArrowLeft className="size-4" /> Back to queue
              </Button>
              <ReportDetail report={selected} />
            </div>
          ) : selectedId && reports ? (
            <EmptyState title="Report not found" description={`No report with ID ${selectedId} exists.`} />
          ) : (
            <EmptyState title="Select a report" description="Choose a report from the queue to inspect evidence and update its status." />
          )}
        </Panel>
      </div>

      <Panel title="Planned capabilities" description="Shown for roadmap context. These are not active and make no changes.">
        <ul className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {PLANNED.map((p) => (
            <li key={p.title} className="flex flex-col gap-1.5 px-4 py-4">
              <span className="flex items-center gap-2 text-sm font-medium">
                <Lock aria-hidden className="size-3.5 text-muted-foreground" />
                {p.title}
              </span>
              <p className="text-sm leading-relaxed text-muted-foreground">{p.body}</p>
              <span className="text-xs font-medium text-muted-foreground">Not yet available</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
