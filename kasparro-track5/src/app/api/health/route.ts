export const runtime = 'nodejs'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'

export async function GET() {
  let dbConnected = false
  try {
    await db.execute(sql`SELECT 1`)
    dbConnected = true
  } catch {}
  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    dbConnected,
  })
}
