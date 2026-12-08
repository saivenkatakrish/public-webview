'use client'

import { useMemo } from 'react'
import { Info } from 'lucide-react'
import { FilterSelect } from '@/components/filter-select'
import { Panel } from '@/components/panel'
import { EmptyState, ErrorState, LoadingBlock, LoadingRows } from '@/components/states'
import { ReportDrawer } from '@/components/reports/report-drawer'
import { useReports } from '@/lib/hooks/use-reports'
import { useQueryState } from '@/lib/hooks/use-query-state'
import { statusCounts } from '@/lib/analytics'
import { CATEGORIES, CATEGORY_LABEL, STATUS_LABEL, STATUS_ORDER, countBy, uniqueWards } from '@/lib/domain'
import type { Report, ReportStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const MARKER: Record<ReportStatus, string> = {
  pending_review: 'bg-warning',
  under_review: 'bg-chart-2',
  in_progress: 'bg-card border-2 border-primary',
  resolved: 'bg-primary',
}

export function WardIntelligenceView() {
  const { reports, error, isLoading, retry } = useReports()
  const { get, set } = useQueryState()
  const wardId = get('ward', 'all')
  const category = get('category', 'all')
  const openId = get('report') || null

  const wards = useMemo(() => uniqueWards(reports ?? []), [reports])
  const scoped = useMemo(
    () =>
      (reports ?? []).filter(
        (r) => (wardId === 'all' || r.ward?.id === wardId) && (category === 'all' || r.category === category),
      ),
    [reports, wardId, category],
  )

  if (error) return <Panel><ErrorState message={error.message} onRetry={retry} /></Panel>

  const wardRows = wards.map((w) => {
    const inWard = (reports ?? []).filter((r) => r.ward?.id === w.id && (category === 'all' || r.category === category))
    return { ...w, total: inWard.length, counts: statusCounts(inWard) }
  })
  const unassigned = (reports ?? []).filter((r) => !r.ward).length
  const localities = countBy(scoped, (r) => r.locality)

  return (
    <div className="flex flex-col gap-6">
      <Panel bodyClassName="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:max-w-xl">
        <FilterSelect
          label="Ward"
          value={wardId}
          onChange={(v) => set({ ward: v })}
          options={[{ value: 'all', label: 'All wards' }, ...wards.map((w) => ({ value: w.id, label: w.name }))]}
        />
        <FilterSelect
          label="Category"
          value={category}
          onChange={(v) => set({ category: v })}
          options={[{ value: 'all', label: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))]}
        />
      </Panel>

      <div className="grid gap-6 xl:grid-cols-5">
        <Panel
          className="xl:col-span-3"
          title="Report locations"
          description={`${scoped.filter((r) => r.location).length} of ${scoped.length} reports have GPS coordinates`}
          bodyClassName="flex flex-col gap-3 p-4"
        >
          <div className="flex items-start gap-2 rounded-md border border-border bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <p>
              No map provider is configured. Points are plotted on a plain coordinate grid from the GPS values each report
              carries. Ward boundaries and street basemap will appear once a map integration is connected.
            </p>
          </div>
          {isLoading ? <LoadingBlock className="aspect-[16/10] p-0" /> : <CoordinatePlot reports={scoped} onSelect={(id) => set({ report: id })} />}
          <ul className="flex flex-wrap gap-4 text-xs text-muted-foreground" aria-label="Marker legend">
            {STATUS_ORDER.map((s) => (
              <li key={s} className="flex items-center gap-1.5">
                <span aria-hidden className={cn('size-2.5 rounded-full', MARKER[s])} />
                {STATUS_LABEL[s]}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="xl:col-span-2" title="Locality breakdown" description={wardId === 'all' ? 'Across all wards' : wards.find((w) => w.id === wardId)?.name}>
          {isLoading ? (
            <LoadingRows rows={6} />
          ) : localities.length === 0 ? (
            <EmptyState title="No localities recorded" description="None of the reports in this scope include a locality." />
          ) : (
            <ul className="divide-y divide-border">
              {localities.map(([name, count]) => (
                <li key={name} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span className="truncate">{name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{count}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Ward-wise status" description="Report counts per ward, split by workflow stage">
        {isLoading ? (
          <LoadingRows rows={4} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
                  <th scope="col" className="px-4 py-2.5 font-medium">Ward</th>
                  {STATUS_ORDER.map((s) => (
                    <th key={s} scope="col" className="px-4 py-2.5 text-right font-medium">{STATUS_LABEL[s]}</th>
                  ))}
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Total</th>
                  <th scope="col" className="w-40 px-4 py-2.5 font-medium"><span className="sr-only">Resolved share</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {wardRows.map((w) => (
                  <tr
                    key={w.id}
                    onClick={() => set({ ward: w.id })}
                    className={cn('cursor-pointer hover:bg-muted/50', wardId === w.id && 'bg-accent/60')}
                  >
                    <th scope="row" className="px-4 py-3 text-left font-medium">{w.name}</th>
                    {STATUS_ORDER.map((s) => (
                      <td key={s} className="px-4 py-3 text-right font-mono text-xs">{w.counts[s]}</td>
                    ))}
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold">{w.total}</td>
                    <td className="px-4 py-3">
                      <div className="flex h-1.5 overflow-hidden rounded-full bg-muted" aria-label={`${w.counts.resolved} of ${w.total} resolved`}>
                        <div className="bg-primary" style={{ width: w.total ? `${(w.counts.resolved / w.total) * 100}%` : 0 }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {unassigned > 0 && (
              <p className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
                {unassigned} report{unassigned === 1 ? ' has' : 's have'} no ward assigned and {unassigned === 1 ? 'is' : 'are'} excluded above.
              </p>
            )}
          </div>
        )}
      </Panel>

      <ReportDrawer reportId={openId} onClose={() => set({ report: null })} />
    </div>
  )
}

function CoordinatePlot({ reports, onSelect }: { reports: Report[]; onSelect: (id: string) => void }) {
  const points = reports.filter((r) => r.location)
  if (points.length === 0) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-md border border-dashed border-border">
        <EmptyState title="No GPS coordinates" description="Reports in this scope were submitted without location data." />
      </div>
    )
  }
  const lats = points.map((r) => r.location!.lat)
  const lngs = points.map((r) => r.location!.lng)
  const pad = 0.002
  const [minLat, maxLat] = [Math.min(...lats) - pad, Math.max(...lats) + pad]
  const [minLng, maxLng] = [Math.min(...lngs) - pad, Math.max(...lngs) + pad]

  return (
    <div
      className="relative aspect-[16/10] overflow-hidden rounded-md border border-border bg-muted/40"
      style={{
        backgroundImage:
          'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
        backgroundSize: '10% 10%',
      }}
      role="group"
      aria-label={`${points.length} report locations`}
    >
      {points.map((r) => {
        const x = ((r.location!.lng - minLng) / (maxLng - minLng)) * 100
        const y = (1 - (r.location!.lat - minLat) / (maxLat - minLat)) * 100
        return (
          <button
            key={r.id}
            type="button"
            onClick={() => onSelect(r.id)}
            title={`${r.id} · ${CATEGORY_LABEL[r.category]} · ${STATUS_LABEL[r.status]}`}
            aria-label={`${r.id}, ${CATEGORY_LABEL[r.category]}, ${STATUS_LABEL[r.status]}, ${r.locality ?? 'unknown locality'}`}
            className={cn(
              'absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card transition-transform hover:scale-150 focus-visible:scale-150 focus-visible:outline-2 focus-visible:outline-ring',
              MARKER[r.status],
            )}
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        )
      })}
      <span className="absolute bottom-1.5 left-2 font-mono text-[10px] text-muted-foreground">
        {minLat.toFixed(3)}, {minLng.toFixed(3)}
      </span>
      <span className="absolute right-2 top-1.5 font-mono text-[10px] text-muted-foreground">
        {maxLat.toFixed(3)}, {maxLng.toFixed(3)}
      </span>
    </div>
  )
}
