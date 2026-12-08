'use client'

import { useState } from 'react'
import { Check, Copy, ExternalLink, MapPin, Mic } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CATEGORY_LABEL, STATUS_LABEL, formatDateTime } from '@/lib/domain'
import type { Report } from '@/lib/types'
import { StatusBadge, StatusDot } from './status-badge'
import { StatusUpdate } from './status-update'
import { PrivateEvidence } from './private-evidence'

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

function CopyValue({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      aria-label={copied ? label + ' copied' : 'Copy ' + label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          setCopied(false)
        }
      }}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
    </Button>
  )
}

export function ReportDetail({ report, showStatusUpdate = true }: { report: Report; showStatusUpdate?: boolean }) {
  const coords = report.location ? `${report.location.lat.toFixed(6)}, ${report.location.lng.toFixed(6)}` : null

  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="break-all font-mono text-sm font-medium">{report.id}</span>
          <CopyValue value={report.id} label="report ID" />
          <StatusBadge status={report.status} />
        </div>
        <p className="text-pretty text-base leading-relaxed">{report.description}</p>
        <dl className="grid grid-cols-2 gap-4">
          <Field label="Category">{CATEGORY_LABEL[report.category]}</Field>
          <Field label="Submitted">{formatDateTime(report.submittedAt)}</Field>
          <Field label="Last staff update">
            {report.statusUpdatedAt ? formatDateTime(report.statusUpdatedAt) + ' IST' : 'Update time unavailable'}
          </Field>
        </dl>
      </header>

      <Section title="Evidence">
        <PrivateEvidence key={report.id} reportId={report.id} />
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
          <Field label="Phone GPS" className="sm:col-span-2">
            {coords ? (
              <span className="grid gap-2">
                <span className="flex flex-wrap items-center gap-2">
                  <MapPin aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="font-mono text-xs">{coords}</span>
                  {report.location?.accuracyMeters != null && (
                    <span className="text-xs text-muted-foreground">±{Math.round(report.location.accuracyMeters)} m</span>
                  )}
                  <CopyValue value={coords} label="coordinates" />
                </span>
                <a
                  href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(coords)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-fit items-center gap-1 font-medium underline underline-offset-4"
                >
                  Open in Maps <ExternalLink aria-hidden className="size-3.5" />
                </a>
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

      <Section title="Recorded activity">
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
