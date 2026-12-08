import { AlertTriangle, Inbox, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function LoadingRows({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn('flex flex-col gap-2 p-4', className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  )
}

export function LoadingBlock({ className }: { className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn('p-4', className)}>
      <Skeleton className="h-full min-h-32 w-full" />
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 px-6 py-12 text-center', className)}>
      <div className="flex size-10 items-center justify-center rounded-full bg-muted">
        <Inbox aria-hidden className="size-5 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">{description}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry, className }: { message?: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center gap-2 px-6 py-12 text-center', className)}>
      <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle aria-hidden className="size-5 text-destructive" />
      </div>
      <p className="text-sm font-medium">Reports could not be loaded</p>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
        {message ?? 'The data source did not respond. Check your connection and try again.'}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw className="size-3.5" />
          Retry
        </Button>
      )}
    </div>
  )
}
