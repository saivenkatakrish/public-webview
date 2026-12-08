'use client'

import { useState } from 'react'
import { Check, Copy, ImageOff, MapPin, Mic, ShieldCheck, ShieldQuestion, ShieldOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CATEGORY_LABEL, STATUS_LABEL, VERIFICATION_LABEL, formatDateTime } from '@/lib/domain'
import type { Report } from '@/lib/types'
import { StatusBadge, StatusDot } from './status-badge'
import { StatusUpdate } from './status-update'

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm leading-relaxed">{children}</dd>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-border pt-5">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

function CopyCoordinates({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      aria-label={copied ? 'Coordinates copied' : 'Copy coordinates'}
      onClick={async () => {
        await navigator.clipboard?.writeText(value)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
    </Button>
  )
}

const VERIFICATION_ICON = { verified: ShieldCheck, needs_review: ShieldQuestion, not_available: ShieldOff }

export function ReportDetail({ report, showStatusUpdate = true }: { report: Report; showStatusUpdate?: boolean }) {
  const VerificationIcon = VERIFICATION_ICON[report.verification.status]
  const coords = report.location ? `${report.location.lat.toFixed(6)}, ${report.location.lng.toFixed(6)}` : null

  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-medium">{report.id}</span>
          <StatusBadge status={report.status} />
        </div>
        <p className="text-pretty text-base leading-relaxed">{report.description}</p>
        <dl className="grid grid-cols-2 gap-4">
          <Field label="Category">{CATEGORY_LABEL[report.category]}</Field>
          <Field label="Submitted">{formatDateTime(report.submittedAt)}</Field>
        </dl>
      </header>

      <Section title="Evidence">
        {report.photoUrl ? (
          <figure className="flex flex-col gap-2">
            <a href={report.photoUrl} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-md border border-border bg-muted">
              <img
                src={report.photoUrl}
                alt={`Citizen photograph for ${report.id}: ${CATEGORY_LABEL[report.category]}`}
                className="aspect-[4/3] w-full object-cover"
              />
            </a>
            <figcaption className="text-xs text-muted-foreground">Submitted photograph · opens full size in a new tab</figcaption>
          </figure>
        ) : (
          <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted text-sm text-muted-foreground">
            <ImageOff aria-hidden className="size-5" />
            No photograph attached
          </div>
        )}
        <div
          className={cn(
            'flex items-start gap-3 rounded-md border p-3',
            report.verification.status === 'verified' && 'border-primary/20 bg-success-soft text-accent-foreground',
            report.verification.status === 'needs_review' && 'border-warning/30 bg-warning-soft text-warning',
            report.verification.status === 'not_available' && 'border-border bg-muted text-muted-foreground',
          )}
        >
          <VerificationIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium">{VERIFICATION_LABEL[report.verification.status]}</p>
            {report.verification.detail && <p className="text-xs leading-relaxed">{report.verification.detail}</p>}
            <p className="text-[11px] opacity-80">Result as returned by the processing backend.</p>
          </div>
        </div>
      </Section>

      <Section title="Location">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Ward">{report.ward?.name ?? <span className="text-muted-foreground">Not assigned</span>}</Field>
          <Field label="Locality">{report.locality ?? <span className="text-muted-foreground">Not provided</span>}</Field>
          <Field label="Spoken landmark" className="sm:col-span-2">
            {report.spokenLandmark ? (
              <span className="flex items-start gap-2">
                <Mic aria-hidden className="mt-1 size-3.5 shrink-0 text-muted-foreground" />
                &ldquo;{report.spokenLandmark}&rdquo;
              </span>
            ) : (
              <span className="text-muted-foreground">No landmark spoken</span>
            )}
          </Field>
          <Field label="GPS coordinates" className="sm:col-span-2">
            {coords ? (
              <span className="flex items-center gap-2">
                <MapPin aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="font-mono text-xs">{coords}</span>
                {report.location?.accuracyMeters && (
                  <span className="text-xs text-muted-foreground">±{report.location.accuracyMeters} m</span>
                )}
                <CopyCoordinates value={coords} />
              </span>
            ) : (
              <span className="text-muted-foreground">GPS not captured for this report</span>
            )}
          </Field>
        </dl>
      </Section>

      {showStatusUpdate && (
        <Section title="Update status">
          <StatusUpdate report={report} />
        </Section>
      )}

      <Section title="Status history">
        {report.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No history recorded.</p>
        ) : (
          <ol className="flex flex-col">
            {[...report.history].reverse().map((event, i, arr) => (
              <li key={`${event.status}-${event.at}`} className="relative flex gap-3 pb-4 last:pb-0">
                {i < arr.length - 1 && <span aria-hidden className="absolute left-[3px] top-4 h-full w-px bg-border" />}
                <span className="mt-1.5">
                  <StatusDot status={event.status} />
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="text-sm font-medium">{STATUS_LABEL[event.status]}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(event.at)}
                    {event.by && <> · {event.by}</>}
                  </p>
                  {event.note && <p className="text-sm leading-relaxed text-foreground/80">{event.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </article>
  )
}
