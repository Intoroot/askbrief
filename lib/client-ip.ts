import 'server-only'
import { headers } from 'next/headers'

const TRUST_PROXY = process.env.TRUST_PROXY === '1' || process.env.TRUST_PROXY === 'true'

export async function getClientIp(): Promise<string> {
  const h = await headers()
  if (TRUST_PROXY) {
    return h.get('cf-connecting-ip') || h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'direct'
  }
  return 'direct'
}
