'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { DATA_SOURCE_LABEL } from '@/lib/api/reports-service'
import { activeNavItem, NAV_ITEMS } from './nav-config'

export function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div
        aria-hidden
        className="flex size-8 items-center justify-center rounded-sm bg-sidebar-primary font-mono text-sm font-medium text-sidebar-primary-foreground"
      >
        PR
      </div>
      <div className="flex flex-col leading-tight">
        <span className="text-sm font-semibold text-sidebar-accent-foreground">Public Report</span>
        <span className="text-xs text-sidebar-muted">Staff Operations</span>
      </div>
    </div>
  )
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const active = activeNavItem(pathname)

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center border-b border-sidebar-border px-5">
        <BrandMark />
      </div>
      <nav aria-label="Primary" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-sidebar-muted">Operations</p>
        {NAV_ITEMS.map((item) => {
          const isActive = item.href === active.href
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                'focus-visible:outline-2 focus-visible:outline-sidebar-ring',
                isActive
                  ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              )}
            >
              {isActive && <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-sidebar-primary" />}
              <Icon className={cn('size-4', isActive ? 'text-sidebar-primary' : 'text-sidebar-muted')} />
              {item.label}
            </Link>
          )
        })}
      </nav>
      <div className="border-t border-sidebar-border px-5 py-4">
        <div className="flex items-center gap-2 text-xs">
          <span aria-hidden className="size-1.5 rounded-full bg-sidebar-muted" />
          <span className="text-sidebar-muted">Data source</span>
        </div>
        <p className="mt-1 text-xs font-medium text-sidebar-foreground">{DATA_SOURCE_LABEL}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-sidebar-muted">Backend integration arrives in Phase 2.</p>
      </div>
    </div>
  )
}
