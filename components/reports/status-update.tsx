'use client'

import { useEffect, useId, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { STATUS_LABEL, STATUS_ORDER } from '@/lib/domain'
import { useUpdateStatus } from '@/lib/hooks/use-reports'
import type { Report, ReportStatus } from '@/lib/types'

export function StatusUpdate({ report }: { report: Report }) {
  const field = useId()
  const [selected, setSelected] = useState(report.status)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const update = useUpdateStatus()

  useEffect(() => {
    setSelected(report.status)
  }, [report.id, report.status])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (selected === report.status || busy) return
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const result = await update({ reportId: report.id, nextStatus: selected })
      setMessage('Saved as ' + STATUS_LABEL[result.status] + '.')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="grid gap-2" onSubmit={submit}>
      <Label htmlFor={field}>Report status</Label>
      <select
        id={field}
        value={selected}
        onChange={(event) => {
          setSelected(event.target.value as ReportStatus)
          setError('')
          setMessage('')
        }}
        disabled={busy}
        className="h-10 rounded-md border border-input bg-background px-3 text-sm"
      >
        {STATUS_ORDER.map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}
      </select>
      <Button type="submit" className="justify-self-start" disabled={busy || selected === report.status}>
        {busy ? 'Saving…' : 'Save status'}
      </Button>
      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  )
}
