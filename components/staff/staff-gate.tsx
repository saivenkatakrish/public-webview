'use client'

import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { ShieldCheck } from 'lucide-react'
import { useStaffAuth } from './auth-provider'
import { useReports } from '@/lib/hooks/use-reports'
import { DataSourceError } from '@/lib/api/reports-service'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-5">
      <section className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-3 bg-[#0b1a30] px-6 py-5 text-white">
          <ShieldCheck aria-hidden className="size-6 text-teal-300" />
          <span className="font-semibold">Public Report</span>
        </div>
        <div className="p-6 sm:p-8">{children}</div>
      </section>
    </main>
  )
}

function SignIn() {
  const { signIn } = useStaffAuth()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(true)
    setError('')
    try {
      await signIn(String(form.get('email') ?? '').trim(), String(form.get('password') ?? ''))
    } catch {
      setError('Sign-in failed. Check your staff email and password.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Frame>
      <h1 className="text-2xl font-semibold">Staff sign in</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sign in to review reports submitted through the Public Report app.</p>
      <form className="mt-6 grid gap-4" onSubmit={submit}>
        <div className="grid gap-2">
          <Label htmlFor="staff-email">Email address</Label>
          <Input id="staff-email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="staff-password">Password</Label>
          <Input id="staff-password" name="password" type="password" autoComplete="current-password" required />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={saving}>{saving ? 'Signing in…' : 'Sign in'}</Button>
      </form>
    </Frame>
  )
}

function AuthorizedQueue({ uid, children }: { uid: string; children: ReactNode }) {
  const { signOut } = useStaffAuth()
  const { reports, error, retry } = useReports()
  const [denied, setDenied] = useState(false)
  const [signOutError, setSignOutError] = useState(false)

  useEffect(() => {
    function handle(event: Event) {
      const detail = (event as CustomEvent<{ uid?: string }>).detail
      if (detail?.uid === uid) setDenied(true)
    }
    window.addEventListener('public-report:access-denied', handle)
    return () => window.removeEventListener('public-report:access-denied', handle)
  }, [uid])

  if (denied || (error instanceof DataSourceError && (error.status === 401 || error.status === 403))) {
    return (
      <Frame>
        <p role="alert" className="font-medium">Staff access could not be verified. Sign in again or contact your administrator.</p>
        <Button className="mt-4" onClick={() => void signOut().catch(() => setSignOutError(true))}>Sign out</Button>
        {signOutError && <p role="alert" className="mt-2 text-sm text-destructive">Could not sign out. Try again.</p>}
      </Frame>
    )
  }
  if (!reports && error) {
    return (
      <Frame>
        <p role="alert">Could not load the staff queue.</p>
        <Button className="mt-4" onClick={() => void retry().catch(() => undefined)}>Retry</Button>
      </Frame>
    )
  }
  if (!reports) return <Frame><p role="status">Checking staff access…</p></Frame>
  return <>{children}</>
}

export function StaffGate({ children }: { children: ReactNode }) {
  const { state, retryConfig } = useStaffAuth()
  if (state.status === 'signed_in') {
    return <AuthorizedQueue key={state.user.uid} uid={state.user.uid}>{children}</AuthorizedQueue>
  }
  if (state.status === 'signed_out') return <SignIn />
  if (state.status === 'config_error') {
    return (
      <Frame>
        <p role="alert">Could not connect to the staff sign-in service.</p>
        <Button className="mt-4" onClick={retryConfig}>Retry</Button>
      </Frame>
    )
  }
  return <Frame><p role="status">Checking your session…</p></Frame>
}
