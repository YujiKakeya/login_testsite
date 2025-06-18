import { NextResponse } from 'next/server'
import { getSessionTimeoutMs, getSessionTimeoutSeconds } from '@/lib/session-config'

export async function GET() {
  return NextResponse.json({
    timeoutMs: getSessionTimeoutMs(),
    timeoutSeconds: getSessionTimeoutSeconds()
  })
}