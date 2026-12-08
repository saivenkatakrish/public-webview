'use client'

import { useState } from 'react'
import { BarList, ColumnChart } from '@/components/charts'
import { FixtureTag, Panel } from '@/components/panel'
import { ErrorState, LoadingBlock, LoadingRows } from '@/components/states'
import { useReports } from '@/lib/hooks/use-reports'
import { reportsService } from '@/lib/api/reports-service'
import { categoryBars, dailySeries, resolutionStats, statusCounts, wardBars, weeklySeries } from '@/lib/analytics'
import { CATEGORIES, CATEGORY_LABEL, formatDuration } from '@/lib/domain'
import { cn } from '@/lib/utils'

type Range = 'daily' | 'weekly'

export function AnalyticsView() {
  const { reports, error, isLoading, retry } = useReports()
  const [range, setRange] = useState<Range>('daily')
  const preview = reportsService.mode === 'preview'

  if (error) return <Panel><ErrorState message={error.message} onRetry={retry} /></Panel>
  const ready = !isLoading && !!reports
  const counts = reports ? statusCounts(reports) : null
  const open = counts ? counts.pending_review + counts.under_review + counts.in_progress : 0
  const total = reports?.length ?? 0

  const byCategory = CATEGORIES.map((c) => {
    const inCat = (reports ?? []).filter((r) => r.category === c)
    return { category: c, total: inCat.length, ...resolutionStats(inCat) }
  }).filter((c) => c.total > 0)

  return (
    <div className="flex flex-col gap-6">
      {preview && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <FixtureTag /> Figures below are computed from preview fixtures, not live municipal data.
        </p>
      )}

      <Panel
        title="Reporting volume"
        description={range === 'daily' ? 'Reports per day, last 30 days' : 'Reports per week, last 8 weeks'}
        bodyClassName="p-4"
        actions={
          <div role="group" aria-label="Time grouping" className="flex rounded-md border border-border p-0.5">
            {(['daily', 'weekly'] as Range[]).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                onClick={() => setRange(r)}
                className={cn(
                  'rounded-sm px-2.5 py-1 text-xs font-medium capitalize',
                  range === r ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {r}
              </button>
            ))}
          </div>
        }
      >
        {!ready ? (
          <LoadingBlock className="h-56 p-0" />
        ) : range === 'daily' ? (
          <ColumnChart data={dailySeries(reports, 30)} height={200} secondaryLabel="Since resolved" labelEvery={5} />
        ) : (
          <ColumnChart data={weeklySeries(reports, 8)} height={200} secondaryLabel="Since resolved" />
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Open vs resolved" description="Current workflow position of all reports" bodyClassName="flex flex-col gap-4 p-4">
          {!ready ? (
            <LoadingRows rows={3} className="p-0" />
          ) : (
            <>
              <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${open} open, ${counts!.resolved} resolved`}>
                <div className="bg-warning" style={{ width: `${(open / Math.max(1, total)) * 100}%` }} />
                <div className="bg-primary" style={{ width: `${(counts!.resolved / Math.max(1, total)) * 100}%` }} />
              </div>
              <dl className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-0.5">
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span aria-hidden className="size-2 rounded-sm bg-warning" /> Open
                  </dt>
                  <dd className="font-mono text-2xl">{open}</dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span aria-hidden className="size-2 rounded-sm bg-primary" /> Resolved
                  </dt>
                  <dd className="font-mono text-2xl">{counts!.resolved}</dd>
                </div>
              </dl>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Open includes Pending Review ({counts!.pending_review}), Under Review ({counts!.under_review}) and In Progress (
                {counts!.in_progress}).
              </p>
            </>
          )}
        </Panel>
        <Panel title="By category" bodyClassName="p-4">
          {!ready ? <LoadingRows rows={5} className="p-0" /> : <BarList data={categoryBars(reports)} />}
        </Panel>
        <Panel title="By ward" bodyClassName="p-4">
          {!ready ? <LoadingRows rows={4} className="p-0" /> : <BarList data={wardBars(reports)} barClassName="bg-chart-2" />}
        </Panel>
      </div>

      <Panel title="Resolution duration" description="Time from submission to resolution. Reports without valid timestamps are excluded.">
        {!ready ? (
          <LoadingRows rows={5} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
                  <th scope="col" className="px-4 py-2.5 font-medium">Category</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Reports</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Resolved</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Median</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Average</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {byCategory.map((c) => (
                  <tr key={c.category}>
                    <th scope="row" className="px-4 py-3 text-left font-medium">{CATEGORY_LABEL[c.category]}</th>
                    <td className="px-4 py-3 text-right font-mono text-xs">{c.total}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">{c.count}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">{c.median != null ? formatDuration(c.median) : '—'}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">{c.mean != null ? formatDuration(c.mean) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
