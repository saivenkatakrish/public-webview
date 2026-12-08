import { bearerFrom, forward, jsonResponse } from '@/lib/upstream'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const token = bearerFrom(request)
  if (!token) return jsonResponse({ error: 'authentication_required' }, 401)
  return forward({ method: 'GET', path: '/api/reports', token })
}
