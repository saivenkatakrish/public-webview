import { cn } from '@/lib/utils'

export interface BarDatum {
  label: string
  value: number
  hint?: string
  href?: string
}

export function BarList({ data, className, barClassName }: { data: BarDatum[]; className?: string; barClassName?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  const total = data.reduce((sum, d) => sum + d.value, 0)
  return (
    <ul className={cn('flex flex-col gap-3', className)}>
      {data.map((d) => {
        const pct = total ? Math.round((d.value / total) * 100) : 0
        return (
          <li key={d.label} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{d.label}</span>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                <span className="text-foreground">{d.value}</span> · {pct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-muted" aria-hidden>
              <div className={cn('h-full rounded-full bg-chart-1', barClassName)} style={{ width: `${(d.value / max) * 100}%` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export interface TrendDatum {
  key: string
  label: string
  value: number
  secondary?: number
}

/** Column chart. When `secondary` is present it is drawn as a stacked lower segment. */
export function ColumnChart({
  data,
  height = 160,
  primaryLabel = 'Reports',
  secondaryLabel,
  labelEvery = 1,
}: {
  data: TrendDatum[]
  height?: number
  primaryLabel?: string
  secondaryLabel?: string
  labelEvery?: number
}) {
  const max = Math.max(1, ...data.map((d) => d.value))
  const ticks = [max, Math.round(max / 2), 0]
  return (
    <figure className="flex flex-col gap-3">
      <div className="flex gap-2">
        <div className="flex flex-col justify-between py-0 text-right font-mono text-[10px] text-muted-foreground" style={{ height }} aria-hidden>
          {ticks.map((t, i) => (
            <span key={i} className="leading-none">
              {t}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden>
            {ticks.map((_, i) => (
              <div key={i} className="border-t border-dashed border-border" />
            ))}
          </div>
          <ol className="relative flex items-end gap-1" style={{ height }}>
            {data.map((d) => {
              const secondary = Math.min(d.secondary ?? 0, d.value)
              return (
                <li
                  key={d.key}
                  className="group flex h-full flex-1 flex-col justify-end"
                  title={`${d.label}: ${d.value} ${primaryLabel.toLowerCase()}${secondaryLabel ? `, ${secondary} ${secondaryLabel.toLowerCase()}` : ''}`}
                >
                  <span className="sr-only">
                    {d.label}: {d.value} {primaryLabel}
                    {secondaryLabel ? `, ${secondary} ${secondaryLabel}` : ''}
                  </span>
                  <div
                    className="flex w-full flex-col justify-end overflow-hidden rounded-t-sm bg-chart-2/85 transition-colors group-hover:bg-chart-2"
                    style={{ height: `${(d.value / max) * 100}%` }}
                    aria-hidden
                  >
                    {secondaryLabel && <div className="w-full bg-chart-1" style={{ height: d.value ? `${(secondary / d.value) * 100}%` : 0 }} />}
                  </div>
                </li>
              )
            })}
          </ol>
          <div className="mt-2 flex gap-1" aria-hidden>
            {data.map((d, i) => (
              <span key={d.key} className="flex-1 truncate text-center font-mono text-[10px] text-muted-foreground">
                {i % labelEvery === 0 ? d.label : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-sm bg-chart-2" /> {primaryLabel}
        </span>
        {secondaryLabel && (
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-sm bg-chart-1" /> {secondaryLabel}
          </span>
        )}
      </figcaption>
    </figure>
  )
}
