import { isSafeReportId, isStatusKey } from '@/lib/domain'
import { bearerFrom, forward, jsonResponse } from '@/lib/upstream'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const token = bearerFrom(request)
  if (!token) return jsonResponse({ error: 'authentication_required' }, 401)

  let input: unknown
  try {
    input = await request.json()
  } catch {
    return jsonResponse({ error: 'invalid_request' }, 400)
  }

  const { id, status } = (input ?? {}) as Record<string, unknown>
  if (!isSafeReportId(id) || !isStatusKey(status)) {
    return jsonResponse({ error: 'invalid_request' }, 400)
  }

  return forward({ method: 'POST', path: '/api/staff/status', token, body: { id, status } })
}
