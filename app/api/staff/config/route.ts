import { forward } from '@/lib/upstream'

export const dynamic = 'force-dynamic'

export async function GET() {
  return forward({ method: 'GET', path: '/api/staff/config' })
}
