'use client'

import { useId, useState } from 'react'
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { NOTE_MIN_LENGTH, STATUS_LABEL, nextAllowedStatus, validateStatusNote } from '@/lib/domain'
import { useUpdateStatus } from '@/lib/hooks/use-reports'
import type { Report } from '@/lib/types'
import { StatusBadge } from './status-badge'

const ACTION_COPY: Record<string, string> = {
  under_review: 'Start review',
  in_progress: 'Mark in progress',
  resolved: 'Mark resolved',
}

export function StatusUpdate({ report }: { report: Report }) {
  const next = nextAllowedStatus(report.status)
  const noteId = useId()
  const errorId = useId()
  const [note, setNote] = useState('')
  const [touched, setTouched] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const update = useUpdateStatus()

  if (!next) {
    return (
      <div className="flex items-start gap-3 rounded-md border border-primary/20 bg-success-soft p-3 text-sm text-accent-foreground">
        <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />
        <p className="leading-relaxed">This report is resolved. No further status changes are available.</p>
      </div>
    )
  }

  const error = validateStatusNote(next, note)
  const required = NOTE_MIN_LENGTH[next] > 0

  async function confirm() {
    if (!next) return
    setSaving(true)
    try {
      await update({ reportId: report.id, nextStatus: next, note })
      toast.success(`${report.id} moved to ${STATUS_LABEL[next]}`)
      setConfirmOpen(false)
      setNote('')
      setTouched(false)
    } catch (e) {
      toast.error('Status not updated', { description: e instanceof Error ? e.message : 'Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        setTouched(true)
        if (!error) setConfirmOpen(true)
      }}
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <StatusBadge status={report.status} />
        <ArrowRight aria-hidden className="size-3.5 text-muted-foreground" />
        <StatusBadge status={next} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={noteId}>
          {next === 'resolved' ? 'Resolution note' : 'Staff note'}{' '}
          <span className="font-normal text-muted-foreground">{required ? '(required)' : '(optional)'}</span>
        </Label>
        <Textarea
          id={noteId}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => setTouched(true)}
          rows={3}
          maxLength={1000}
          aria-invalid={touched && !!error}
          aria-describedby={touched && error ? errorId : undefined}
          placeholder={
            next === 'resolved' ? 'Describe the work completed and how it was verified on site.' : 'Visible in the status history.'
          }
        />
        {touched && error && (
          <p id={errorId} className="text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
      <Button type="submit" className="self-start">
        {ACTION_COPY[next]}
      </Button>

      <Dialog open={confirmOpen} onOpenChange={(open) => !saving && setConfirmOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm status change</DialogTitle>
            <DialogDescription>
              {report.id} will move from {STATUS_LABEL[report.status]} to {STATUS_LABEL[next]}. This is recorded in the
              status history and cannot be reversed from this screen.
            </DialogDescription>
          </DialogHeader>
          {note.trim() && (
            <blockquote className="rounded-md border border-border bg-muted p-3 text-sm leading-relaxed">{note.trim()}</blockquote>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={confirm} disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  )
}
