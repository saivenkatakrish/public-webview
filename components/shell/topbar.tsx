'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { Bell, LogOut, Menu, Search, Settings, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useReports, useStaffProfile } from '@/lib/hooks/use-reports'
import { CATEGORY_LABEL, ROLE_LABEL, formatDateTime } from '@/lib/domain'
import { activeNavItem } from './nav-config'
import { SidebarNav } from './sidebar-nav'
import { LogoutDialog } from './logout-dialog'

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

export function Topbar() {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const active = activeNavItem(pathname)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [query, setQuery] = useState(pathname === '/reports' ? (searchParams.get('q') ?? '') : '')
  const { profile } = useStaffProfile()
  const { reports } = useReports()
  const pending = (reports ?? [])
    .filter((r) => r.status === 'pending_review')
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))

  function submitSearch(e: React.FormEvent) {
    e.preventDefault()
    const q = query.trim()
    router.push(q ? `/reports?q=${encodeURIComponent(q)}` : '/reports')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="flex h-16 items-center gap-3 px-4 md:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Open navigation"
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="size-5" />
        </Button>

        <div className="flex min-w-0 flex-col">
          <h1 className="truncate text-base font-semibold leading-tight md:text-lg">{active.label}</h1>
          <p className="hidden truncate text-xs text-muted-foreground sm:block">
            {active.description}
            {profile?.ward && <> · {profile.ward.name}</>}
          </p>
        </div>

        <form role="search" onSubmit={submitSearch} className="ml-auto hidden w-full max-w-xs md:block">
          <label htmlFor="global-search" className="sr-only">
            Search reports
          </label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="global-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, locality, description"
              className="h-9 bg-background pl-8"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="Search reports" nativeButton={false} render={<Link href="/reports" />}>
            <Search className="size-5" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${pending.length} pending review`} />
              }
            >
              <Bell className="size-5" />
              {pending.length > 0 && (
                <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-warning px-1 font-mono text-[10px] leading-4 text-primary-foreground">
                  {pending.length > 9 ? '9+' : pending.length}
                </span>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>Pending review</span>
                  <span className="font-mono text-xs text-muted-foreground">{pending.length}</span>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              {pending.length === 0 ? (
                <p className="px-2 py-4 text-center text-sm text-muted-foreground">No reports waiting for review.</p>
              ) : (
                pending.slice(0, 5).map((r) => (
                  <DropdownMenuItem
                    key={r.id}
                    onClick={() => router.push(`/issues?id=${r.id}`)}
                    className="flex flex-col items-start gap-0.5"
                  >
                    <span className="flex w-full items-center justify-between gap-2">
                      <span className="font-mono text-xs">{r.id}</span>
                      <span className="text-xs text-muted-foreground">{formatDateTime(r.submittedAt)}</span>
                    </span>
                    <span className="text-sm">
                      {CATEGORY_LABEL[r.category]} · {r.locality ?? 'Unknown locality'}
                    </span>
                  </DropdownMenuItem>
                ))
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/reports?status=pending_review')}>
                View all pending reports
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" className="h-10 gap-2 px-2" aria-label="Staff profile menu" />}
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                {profile ? initials(profile.name) : <UserRound className="size-4" />}
              </span>
              <span className="hidden flex-col items-start leading-tight xl:flex">
                <span className="text-sm font-medium">{profile?.name ?? 'Loading…'}</span>
                <span className="text-xs text-muted-foreground">{profile ? ROLE_LABEL[profile.role] : ''}</span>
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  <span className="block text-sm font-medium text-foreground">{profile?.name}</span>
                  <span className="block text-xs font-normal">{profile?.email}</span>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/settings')}>
                <Settings className="size-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => setLogoutOpen(true)}>
                <LogOut className="size-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-0" showCloseButton={false}>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
      <LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
    </header>
  )
}
