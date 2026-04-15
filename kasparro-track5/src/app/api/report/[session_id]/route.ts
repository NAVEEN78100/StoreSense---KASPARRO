export const runtime = 'nodejs'
import { NextRequest, NextResponse } from 'next/server'
import { db, diagnosticSessions, gapResults, actionItems } from '@/lib/db'
import { eq } from 'drizzle-orm'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ session_id: string }> }
) {
  try {
    const { session_id } = await params

    const [session] = await db
      .select()
      .from(diagnosticSessions)
      .where(eq(diagnosticSessions.id, session_id))
      .limit(1)

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    const gaps = await db
      .select()
      .from(gapResults)
      .where(eq(gapResults.sessionId, session_id))

    const actions = await db
      .select()
      .from(actionItems)
      .where(eq(actionItems.sessionId, session_id))
      .orderBy(actionItems.priority)

    return NextResponse.json({ session, gaps, actions })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
