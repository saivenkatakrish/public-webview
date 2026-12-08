'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { reportsService } from '@/lib/api/reports-service'

export function PrivateEvidence({ reportId }: { reportId: string }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const active = useRef(false)
  const objectUrl = useRef('')

  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    }
  }, [])

  async function load() {
    setLoading(true)
    setError('')
    try {
      const blob = await reportsService.fetchPhoto(reportId)
      if (!active.current) return
      objectUrl.current = URL.createObjectURL(blob)
      setUrl(objectUrl.current)
    } catch (failure) {
      if (active.current) setError(failure instanceof Error ? failure.message : 'Could not load the photograph.')
    } finally {
      if (active.current) setLoading(false)
    }
  }

  if (url) {
    return (
      <figure className="overflow-hidden rounded-md border border-border bg-muted">
        <img src={url} alt="Photograph submitted with this report" className="max-h-96 w-full object-contain" />
      </figure>
    )
  }
  return (
    <div className="grid justify-items-start gap-2">
      <Button type="button" variant="outline" disabled={loading} onClick={() => void load()}>
        {loading ? 'Loading photo…' : 'View submitted photo'}
      </Button>
      {error && <p role="alert" className="text-sm text-muted-foreground">{error}</p>}
    </div>
  )
}
