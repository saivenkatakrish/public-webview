'use client'

import { useState } from 'react'
import { KeyRound, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Panel } from '@/components/panel'
import { LoadingRows } from '@/components/states'
import { LogoutDialog } from '@/components/shell/logout-dialog'
import { useStaffProfile } from '@/lib/hooks/use-reports'
import { DATA_SOURCE_LABEL } from '@/lib/api/reports-service'
import { ROLE_LABEL } from '@/lib/domain'

const NOTIFICATIONS = [
  { id: 'new', label: 'New reports in my ward', description: 'Alert when a citizen submits a report.' },
  { id: 'overdue', label: 'Overdue reviews', description: 'Daily reminder for reports pending more than 2 days.' },
  { id: 'flagged', label: 'Flagged photographs', description: 'When verification marks evidence for manual review.' },
]

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  )
}

export function SettingsView() {
  const { profile, isLoading } = useStaffProfile()
  const [prefs, setPrefs] = useState<Record<string, boolean>>({ new: true, overdue: true, flagged: false })
  const [logoutOpen, setLogoutOpen] = useState(false)

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Panel title="Profile" description="Managed by your municipal administrator">
        {isLoading || !profile ? (
          <LoadingRows rows={5} />
        ) : (
          <dl className="divide-y divide-border">
            <Row label="Name" value={profile.name} />
            <Row label="Designation" value={profile.designation} />
            <Row label="Email" value={profile.email} />
            <Row label="Phone" value={profile.phone ?? <span className="text-muted-foreground">Not provided</span>} />
            <Row label="Role" value={ROLE_LABEL[profile.role]} />
            <Row label="Assigned ward" value={profile.ward?.name ?? <span className="text-muted-foreground">All wards</span>} />
            <Row label="Staff ID" value={<span className="font-mono text-xs">{profile.id}</span>} />
          </dl>
        )}
      </Panel>

      <Panel title="Notifications" description="Preferences are kept for this session until account settings are connected to the backend.">
        <ul className="divide-y divide-border">
          {NOTIFICATIONS.map((n) => (
            <li key={n.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <label htmlFor={`notify-${n.id}`} className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{n.label}</span>
                <span className="text-xs leading-relaxed text-muted-foreground">{n.description}</span>
              </label>
              <Switch
                id={`notify-${n.id}`}
                checked={prefs[n.id]}
                onCheckedChange={(checked) => {
                  setPrefs((p) => ({ ...p, [n.id]: checked }))
                  toast(`${n.label} ${checked ? 'on' : 'off'}`)
                }}
              />
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Account">
        <div className="divide-y divide-border">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Password</span>
              <span className="text-xs text-muted-foreground">Handled by the staff sign-in provider. Not yet available here.</span>
            </div>
            <Button variant="outline" size="sm" disabled>
              <KeyRound className="size-3.5" /> Change password
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Data source</span>
              <span className="text-xs text-muted-foreground">Where report data is loaded from</span>
            </div>
            <span className="font-mono text-xs">{DATA_SOURCE_LABEL}</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Sign out</span>
              <span className="text-xs text-muted-foreground">End your session on this device</span>
            </div>
            <Button variant="destructive" size="sm" onClick={() => setLogoutOpen(true)}>
              <LogOut className="size-3.5" /> Log out
            </Button>
          </div>
        </div>
      </Panel>

      <LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
    </div>
  )
}
