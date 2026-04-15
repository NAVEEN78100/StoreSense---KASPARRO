export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { ShopifyClient, ShopifyClientError } from '@/lib/shopify/client'

function getBuyerIp(request: NextRequest): string | undefined {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim()
    if (firstIp) return firstIp
  }

  const realIp = request.headers.get('x-real-ip')?.trim()
  return realIp || undefined
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const b = body as Record<string, unknown>

    if (!b.storeUrl || typeof b.storeUrl !== 'string' || b.storeUrl.trim() === '') {
      return NextResponse.json({ error: 'storeUrl is required' }, { status: 400 })
    }

    if (!b.storefrontToken || typeof b.storefrontToken !== 'string') {
      return NextResponse.json({ error: 'storefrontToken is required' }, { status: 400 })
    }

    const client = new ShopifyClient(
      b.storeUrl.trim(),
      b.storefrontToken.trim(),
      getBuyerIp(request),
    )
    const result = await client.validate()

    if (!result.valid) {
      return NextResponse.json(
        { valid: false, error: result.error },
        { status: 502 },
      )
    }

    return NextResponse.json({ valid: true, storeName: result.storeName })
  } catch (err) {
    if (err instanceof ShopifyClientError) {
      return NextResponse.json({ error: err.message }, { status: 502 })
    }
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
