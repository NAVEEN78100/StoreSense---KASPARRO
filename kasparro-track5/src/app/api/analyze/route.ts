export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db, diagnosticSessions, gapResults, actionItems } from '@/lib/db'
import { ShopifyClient } from '@/lib/shopify/client'
import { buildStoreContext } from '@/lib/shopify/context-builder'
import { validateAnalyzeInput } from '@/lib/validators'
import { runPerceptionEngine } from '@/lib/ai/perception-engine'
import { runScoringEngine } from '@/lib/analysis/scoring-engine'
import { getCachedReport, setCachedReport } from '@/lib/cache/session-cache'

function getBuyerIp(request: NextRequest): string | undefined {
  const fwd = request.headers.get('x-forwarded-for')
  if (fwd) {
    const first = fwd.split(',')[0]?.trim()
    if (first) return first
  }
  return request.headers.get('x-real-ip')?.trim() || undefined
}

export async function POST(request: NextRequest) {
  let sessionId: string | undefined

  try {
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const validation = validateAnalyzeInput(body)
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const { storeUrl, storefrontToken } = validation
    const client = new ShopifyClient(storeUrl, storefrontToken, getBuyerIp(request))

    // M1 — Fetch store data in parallel
    const [products, policies] = await Promise.all([
      client.fetchProducts(),
      client.fetchPolicies(),
    ])

    const storeContext = buildStoreContext(storeUrl, products, policies)

    // M5 — Check in-memory cache before running expensive AI queries
    const cached = getCachedReport(storeContext.catalogHash)
    if (cached) {
      return NextResponse.json({ sessionId: cached.sessionId, report: cached, fromCache: true })
    }

    // Persist session
    const [session] = await db
      .insert(diagnosticSessions)
      .values({
        storeUrl,
        catalogHash: storeContext.catalogHash,
        status: 'running',
      })
      .returning({ id: diagnosticSessions.id })

    sessionId = session.id

    // M2 — AI Perception Engine (concurrency-limited, 3 at a time)
    const perceptionResult = await runPerceptionEngine(storeContext)

    // Persist gap_results rows
    await db.insert(gapResults).values(
      perceptionResult.results.map(r => ({
        sessionId: sessionId!,
        queryText: r.queryText,
        queryType: r.queryType,
        claudeAnswer: r.claudeAnswer,
        confidence: r.confidence,
        gapFound: r.gapFound,
        gapDescription: r.gapDescription,
        impact: r.impact,
        category: r.category,
      })),
    )

    // M3 — Deterministic scoring engine
    const report = {
      ...runScoringEngine(sessionId, storeContext, perceptionResult),
      gapResults: perceptionResult.results,
    }

    // Persist action_items
    if (report.actionItems.length > 0) {
      await db.insert(actionItems).values(
        report.actionItems.map(item => ({
          sessionId: sessionId!,
          priority: item.priority,
          category: item.category,
          problem: item.problem,
          suggestedFix: item.suggestedFix,
          impact: item.impact,
          scoreDeltaEstimate: item.scoreDeltaEstimate,
        })),
      )
    }

    // Update session with final scores
    await db
      .update(diagnosticSessions)
      .set({
        status: 'complete',
        eligibilityScore: report.eligibilityScore,
        inclusionVolatility: report.inclusionVolatility,
        gapsFound: perceptionResult.gapsFound,
        totalQueries: perceptionResult.totalQueries,
        revenueExposureLow: report.revenueExposureLow,
        revenueExposureHigh: report.revenueExposureHigh,
      })
      .where(eq(diagnosticSessions.id, sessionId!))

    // M5 — Cache completed report
    setCachedReport(storeContext.catalogHash, { ...report, sessionId })

    return NextResponse.json({ sessionId, report })
  } catch (err) {
    // Mark session failed if it was created
    if (sessionId) {
      await db
        .update(diagnosticSessions)
        .set({ status: 'failed' })
        .where(eq(diagnosticSessions.id, sessionId))
        .catch(() => undefined)
    }
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
