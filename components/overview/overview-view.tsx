'use client'

import Link from 'next/link'
import { AlertCircle, ArrowUpRight, ShieldQuestion } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BarList, ColumnChart } from '@/components/charts'
import { FixtureTag, Panel } from '@/components/panel'
import { EmptyState, ErrorState, LoadingBlock, LoadingRows } from '@/components/states'
import { StatusBadge } from '@/components/reports/status-badge'
import { useReports } from '@/lib/hooks/use-reports'
import { attentionReports, categoryBars, dailySeries, referenceNow, statusCounts, wardBars } from '@/lib/analytics'
import { CATEGORY_LABEL, STATUS_LABEL, STATUS_ORDER, daysSince, formatDateTime } from '@/lib/domain'
import { reportsService } from '@/lib/api/reports-service'
import { cn } from '@/lib/utils'

export function OverviewView() {
  const { reports, error, isLoading, retry } = useReports()
  const preview = reportsService.mode === 'preview'

  if (error) return <Panel><ErrorState message={error.message} onRetry={retry} /></Panel>

  const counts = reports ? statusCounts(reports) : null
  const recent = reports ? [...reports].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 6) : []
  const attention = reports ? attentionReports(reports) : []
  const now = referenceNow()

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Report status summary" className="grid grid-cols-2 overflow-hidden rounded-md border border-border bg-card shadow-xs sm:grid-cols-5 [&>a:first-child]:col-span-2 sm:[&>a:first-child]:col-span-1">
        <StatCell label="Total reports" value={reports?.length} href="/reports" emphasis />
        {STATUS_ORDER.map((s) => (
          <StatCell key={s} label={STATUS_LABEL[s]} value={counts?.[s]} href={`/reports?status=${s}`} status={s} />
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Recent incoming reports"
          description="Latest submissions from the citizen app"
          actions={
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/reports" />}>
              View all <ArrowUpRight className="size-3.5" />
            </Button>
          }
        >
          {isLoading ? (
            <LoadingRows rows={6} />
          ) : recent.length === 0 ? (
            <EmptyState title="No reports yet" description="New citizen submissions will appear here." />
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/reports?report=${r.id}`}
                    className="flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none sm:flex-row sm:items-center sm:gap-4"
                  >
                    <span className="w-28 shrink-0 font-mono text-xs text-muted-foreground">{r.id}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium">{CATEGORY_LABEL[r.category]}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {r.ward?.name ?? 'Unassigned'} · {r.locality ?? '—'} · {formatDateTime(r.submittedAt)}
                      </span>
                    </span>
                    <StatusBadge status={r.status} className="self-start sm:self-center" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={
            <span className="flex items-center gap-2">
              Requires attention
              {attention.length > 0 && (
                <span className="rounded-sm bg-warning-soft px-1.5 font-mono text-xs text-warning">{attention.length}</span>
              )}
            </span>
          }
          description="Unreviewed after 2 days, or photo flagged for manual review"
        >
          {isLoading ? (
            <LoadingRows rows={5} />
          ) : attention.length === 0 ? (
            <EmptyState title="Nothing overdue" description="All reports are within review targets." />
          ) : (
            <ul className="max-h-96 divide-y divide-border overflow-y-auto">
              {attention.slice(0, 8).map((r) => {
                const flagged = r.verification.status === 'needs_review'
                return (
                  <li key={r.id}>
                    <Link href={`/issues?id=${r.id}`} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/60">
                      {flagged ? (
                        <ShieldQuestion aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
                      ) : (
                        <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
                      )}
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-sm font-medium">
                          <span className="font-mono text-xs text-muted-foreground">{r.id}</span> {CATEGORY_LABEL[r.category]}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {flagged ? 'Photo needs manual review' : `Waiting ${daysSince(r.submittedAt, now)} days`} ·{' '}
                          {r.locality ?? 'Unknown locality'}
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        title="Daily reporting trend"
        description="Reports submitted per day over the last 14 days, with the share since resolved"
        actions={preview ? <FixtureTag /> : undefined}
        bodyClassName="p-4"
      >
        {isLoading || !reports ? (
          <LoadingBlock className="h-48 p-0" />
        ) : (
          <ColumnChart data={dailySeries(reports, 14)} secondaryLabel="Since resolved" labelEvery={2} />
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Complaint categories" description="Distribution of all reports by issue type" bodyClassName="p-4">
          {isLoading || !reports ? <LoadingRows rows={5} className="p-0" /> : <BarList data={categoryBars(reports)} />}
        </Panel>
        <Panel
          title="Ward-wise distribution"
          description="Reports by assigned ward"
          bodyClassName="p-4"
          actions={
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/wards" />}>
              Ward intelligence <ArrowUpRight className="size-3.5" />
            </Button>
          }
        >
          {isLoading || !reports ? (
            <LoadingRows rows={4} className="p-0" />
          ) : (
            <BarList data={wardBars(reports)} barClassName="bg-chart-2" />
          )}
        </Panel>
      </div>
    </div>
  )
}

function StatCell({
  label,
  value,
  href,
  emphasis,
  status,
}: {
  label: string
  value?: number
  href: string
  emphasis?: boolean
  status?: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        'group flex flex-col gap-1 border-b border-r border-border px-4 py-4 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none',
        emphasis && 'bg-sidebar text-sidebar-accent-foreground hover:bg-sidebar-accent focus-visible:bg-sidebar-accent',
      )}
    >
      <span className={cn('flex items-center gap-2 text-xs font-medium', emphasis ? 'text-sidebar-muted' : 'text-muted-foreground')}>
        {status && (
          <span
            aria-hidden
            className={cn(
              'size-1.5 rounded-full',
              status === 'pending_review' && 'bg-warning',
              status === 'under_review' && 'bg-chart-2',
              status === 'in_progress' && 'border-2 border-primary',
              status === 'resolved' && 'bg-primary',
            )}
          />
        )}
        {label}
      </span>
      <span className="font-mono text-2xl font-medium tabular-nums">{value ?? '—'}</span>
    </Link>
  )
}
