export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { runSimulation } from '@/lib/ai/simulator'

export async function POST(req: NextRequest) {
  try {
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const b = body as Record<string, unknown>
    const { queryText, originalProductText, proposedFixText, queryType } = b

    if (
      !queryText ||
      typeof queryText !== 'string' ||
      !originalProductText ||
      typeof originalProductText !== 'string' ||
      !proposedFixText ||
      typeof proposedFixText !== 'string'
    ) {
      return NextResponse.json(
        { error: 'Missing required fields: queryText, originalProductText, proposedFixText' },
        { status: 400 },
      )
    }

    const result = await runSimulation(
      queryText,
      originalProductText,
      proposedFixText,
      typeof queryType === 'string' ? queryType : 'comparative',
    )

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
