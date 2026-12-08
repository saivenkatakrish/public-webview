import { isSafeReportId } from '@/lib/domain'
import { bearerFrom, forward, jsonResponse } from '@/lib/upstream'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = bearerFrom(request)
  if (!token) return jsonResponse({ error: 'authentication_required' }, 401)

  const { id } = await params
  if (!isSafeReportId(id)) return jsonResponse({ error: 'invalid_request' }, 400)

  return forward({
    method: 'GET',
    path: `/api/reports/${encodeURIComponent(id)}/photo`,
    token,
    accept: 'image/jpeg',
  })
}
