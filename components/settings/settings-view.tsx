'use client'

import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/panel'
import { LogoutDialog } from '@/components/shell/logout-dialog'
import { useStaffProfile } from '@/lib/hooks/use-reports'

export function SettingsView() {
  const { profile, error } = useStaffProfile()
  const [open, setOpen] = useState(false)

  return (
    <div className="grid max-w-3xl gap-6">
      <Panel title="Staff account">
        <div className="grid gap-1 px-4 py-3">
          <p className="text-sm text-muted-foreground">Signed-in email</p>
          <p className="break-all">{profile?.email || (error ? 'Email unavailable' : 'Loading account…')}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
          <p className="text-sm text-muted-foreground">End the session on this device.</p>
          <Button variant="outline" onClick={() => setOpen(true)}>
            <LogOut className="size-4" aria-hidden /> Sign out
          </Button>
        </div>
      </Panel>
      <LogoutDialog open={open} onOpenChange={setOpen} />
    </div>
  )
}
