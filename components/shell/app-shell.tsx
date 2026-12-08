import { FlaskConical } from 'lucide-react'
import { reportsService } from '@/lib/api/reports-service'
import { SidebarNav } from './sidebar-nav'
import { Topbar } from './topbar'

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 lg:block">
        <SidebarNav />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        {reportsService.mode === 'preview' && (
          <div role="note" className="flex items-center gap-2 border-b border-border bg-warning-soft px-4 py-2 text-xs text-warning md:px-6">
            <FlaskConical aria-hidden className="size-3.5 shrink-0" />
            <span>
              <strong className="font-semibold">Preview data.</strong> Records, wards and photographs are synthetic
              fixtures for interface development — not live citizen reports. Status changes last only for this session.
            </span>
          </div>
        )}
        <main className="flex-1 px-4 py-6 md:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  )
}
