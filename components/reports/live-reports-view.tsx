'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Eye, RefreshCw, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DateInput, FilterSelect } from '@/components/filter-select'
import { Panel } from '@/components/panel'
import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { useReports } from '@/lib/hooks/use-reports'
import { useQueryState } from '@/lib/hooks/use-query-state'
import {
  CATEGORIES,
  CATEGORY_LABEL,
  STATUS_LABEL,
  STATUS_ORDER,
  filterReports,
  formatDate,
  sortReports,
  uniqueWards,
} from '@/lib/domain'
import type { IssueCategory, ReportStatus, SortDirection, SortKey } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ReportDrawer } from './report-drawer'
import { StatusBadge } from './status-badge'

const PAGE_SIZE = 10

const COLUMNS: { key: SortKey | null; label: string; className?: string }[] = [
  { key: 'id', label: 'Report ID', className: 'w-32' },
  { key: 'category', label: 'Issue category', className: 'w-44' },
  { key: null, label: 'Description' },
  { key: 'ward', label: 'Ward / Locality', className: 'w-48' },
  { key: 'submittedAt', label: 'Submitted', className: 'w-32' },
  { key: 'status', label: 'Status', className: 'w-36' },
]

export function LiveReportsView() {
  const { reports, error, isLoading, isValidating, retry } = useReports()
  const { get, set } = useQueryState()

  const urlQ = get('q')
  const [searchDraft, setSearchDraft] = useState(urlQ)
  useEffect(() => setSearchDraft(urlQ), [urlQ])
  useEffect(() => {
    if (searchDraft === urlQ) return
    const t = setTimeout(() => set({ q: searchDraft.trim() || null, page: null }), 250)
    return () => clearTimeout(t)
  }, [searchDraft, urlQ, set])

  const filters = {
    q: urlQ,
    category: get('category', 'all') as IssueCategory | 'all',
    wardId: get('ward', 'all'),
    status: get('status', 'all') as ReportStatus | 'all',
    from: get('from'),
    to: get('to'),
  }
  const sortKey = get('sort', 'submittedAt') as SortKey
  const sortDir = get('dir', 'desc') as SortDirection
  const openId = get('report') || null

  const wards = useMemo(() => uniqueWards(reports ?? []), [reports])
  const filtered = useMemo(
    () => sortReports(filterReports(reports ?? [], filters), sortKey, sortDir),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reports, urlQ, filters.category, filters.wardId, filters.status, filters.from, filters.to, sortKey, sortDir],
  )
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const page = Math.min(Math.max(1, Number(get('page', '1')) || 1), pageCount)
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const activeFilterCount = [filters.category, filters.wardId, filters.status].filter((v) => v !== 'all').length + (filters.from ? 1 : 0) + (filters.to ? 1 : 0) + (urlQ ? 1 : 0)

  function toggleSort(key: SortKey) {
    if (sortKey === key) set({ dir: sortDir === 'asc' ? 'desc' : 'asc' })
    else set({ sort: key, dir: key === 'submittedAt' ? 'desc' : 'asc' })
  }

  const setFilter = (key: string, value: string) => set({ [key]: value, page: null })
  const clearAll = () => {
    setSearchDraft('')
    set({ q: null, category: null, ward: null, status: null, from: null, to: null, page: null })
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel bodyClassName="flex flex-col gap-4 p-4">
        <div className="relative">
          <label htmlFor="reports-search" className="sr-only">
            Search reports
          </label>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="reports-search"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            placeholder="Search by report ID, description, landmark, locality or ward"
            className="h-10 pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <FilterSelect
            label="Category"
            value={filters.category}
            onChange={(v) => setFilter('category', v)}
            options={[{ value: 'all', label: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))]}
          />
          <FilterSelect
            label="Ward"
            value={filters.wardId}
            onChange={(v) => setFilter('ward', v)}
            options={[{ value: 'all', label: 'All wards' }, ...wards.map((w) => ({ value: w.id, label: w.name }))]}
          />
          <FilterSelect
            label="Status"
            value={filters.status}
            onChange={(v) => setFilter('status', v)}
            options={[{ value: 'all', label: 'All statuses' }, ...STATUS_ORDER.map((s) => ({ value: s, label: STATUS_LABEL[s] }))]}
          />
          <DateInput label="From" value={filters.from} max={filters.to || undefined} onChange={(v) => setFilter('from', v)} />
          <DateInput label="To" value={filters.to} min={filters.from || undefined} onChange={(v) => setFilter('to', v)} />
          <div className="flex items-end">
            <Button variant="outline" className="h-9 w-full" onClick={clearAll} disabled={activeFilterCount === 0}>
              <X className="size-4" />
              Clear filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
            </Button>
          </div>
        </div>
      </Panel>

      <Panel
        title={
          <span aria-live="polite">
            {isLoading ? 'Loading reports…' : `${filtered.length} report${filtered.length === 1 ? '' : 's'}`}
          </span>
        }
        description={reports && filtered.length !== reports.length
          ? `Filtered from ${reports.length} loaded reports`
          : 'Latest 100 reports from the citizen app'}
        actions={
          <Button variant="outline" size="sm" disabled={isValidating} onClick={() => void retry().catch(() => undefined)}>
            <RefreshCw aria-hidden className={cn('size-4', isValidating && 'motion-safe:animate-spin')} />
            {isValidating ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      >
        {error ? (
          <ErrorState message={error.message} onRetry={retry} />
        ) : isLoading ? (
          <LoadingRows rows={10} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={activeFilterCount ? 'No reports match these filters' : 'No reports yet'}
            description={activeFilterCount ? 'Try widening the date range or clearing a filter.' : 'New reports submitted in the Android app will appear here.'}
            action={
              <Button variant="outline" size="sm" onClick={clearAll}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[880px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-left">
                    {COLUMNS.map((col) => (
                      <th
                        key={col.label}
                        scope="col"
                        className={cn('px-4 py-2.5 text-xs font-medium text-muted-foreground', col.className)}
                        aria-sort={col.key && sortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
                      >
                        {col.key ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(col.key as SortKey)}
                            className="-mx-1 inline-flex items-center gap-1 rounded-sm px-1 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                          >
                            {col.label}
                            {sortKey === col.key ? (
                              sortDir === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />
                            ) : (
                              <ArrowUpDown className="size-3 opacity-50" />
                            )}
                          </button>
                        ) : (
                          col.label
                        )}
                      </th>
                    ))}
                    <th scope="col" className="w-20 px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((r) => (
                    <tr
                      key={r.id}
                      className={cn('cursor-pointer transition-colors hover:bg-muted/50', openId === r.id && 'bg-accent/60')}
                      onClick={() => set({ report: r.id })}
                    >
                      <td className="px-4 py-3 font-mono text-xs">{r.id}</td>
                      <td className="px-4 py-3">{CATEGORY_LABEL[r.category]}</td>
                      <td className="max-w-0 px-4 py-3">
                        <p className="truncate text-muted-foreground">{r.description}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block">{r.ward?.name ?? 'Unassigned'}</span>
                        <span className="block text-xs text-muted-foreground">{r.spokenLandmark ?? 'Location unavailable'}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(r.submittedAt)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            set({ report: r.id })
                          }}
                          aria-label={`Inspect ${r.id}`}
                        >
                          <Eye className="size-4" />
                          <span className="hidden xl:inline">Inspect</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
              {rows.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => set({ report: r.id })}
                    className="flex w-full flex-col gap-1.5 px-4 py-3 text-left hover:bg-muted/50"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs">{r.id}</span>
                      <StatusBadge status={r.status} />
                    </span>
                    <span className="text-sm font-medium">{CATEGORY_LABEL[r.category]}</span>
                    <span className="line-clamp-2 text-sm text-muted-foreground">{r.description}</span>
                    <span className="text-xs text-muted-foreground">
                      {r.ward?.name ?? 'Unassigned'} · {r.locality ?? '—'} · {formatDate(r.submittedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
              <p className="text-xs text-muted-foreground">
                Showing <span className="font-mono text-foreground">{(page - 1) * PAGE_SIZE + 1}</span>–
                <span className="font-mono text-foreground">{Math.min(page * PAGE_SIZE, filtered.length)}</span> of{' '}
                <span className="font-mono text-foreground">{filtered.length}</span>
              </p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="px-2 font-mono text-xs">
                  {page} / {pageCount}
                </span>
                <Button variant="outline" size="icon-sm" aria-label="Next page" disabled={page >= pageCount} onClick={() => set({ page: String(page + 1) })}>
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </nav>
          </>
        )}
      </Panel>

      <ReportDrawer reportId={openId} onClose={() => set({ report: null })} />
    </div>
  )
}
