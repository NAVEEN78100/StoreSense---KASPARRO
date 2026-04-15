'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import ScoreRing from '@/components/dashboard/ScoreRing'
import GapCards from '@/components/dashboard/GapCards'
import ActionPlan from '@/components/dashboard/ActionPlan'
import SKUTable from '@/components/dashboard/SKUTable'
import SimulatorPanel from '@/components/dashboard/SimulatorPanel'
import ScoreBreakdown from '@/components/dashboard/ScoreBreakdown'
import ExecutiveSummary from '@/components/dashboard/ExecutiveSummary'

function StatCard({ label, value, unit }: { label: string; value: any; unit: string }) {
  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4">
      <div className="text-xs text-neutral-500 font-mono uppercase tracking-wider">{label}</div>
      <div className="text-2xl font-bold mt-1 text-white font-mono">{value}</div>
      <div className="text-xs text-neutral-600 mt-0.5">{unit}</div>
    </div>
  )
}

function ExportButton({ report, sessionId }: { report: any; sessionId: string }) {
  const handleExport = () => {
    const payload = JSON.stringify({ sessionId, report, exportedAt: new Date().toISOString() }, null, 2)
    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kasparro-report-${sessionId.slice(0, 8)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <button
      onClick={handleExport}
      className="text-xs font-mono border border-neutral-700 px-3 py-1.5 rounded hover:border-green-400 transition-colors"
    >
      ↓ Export JSON
    </button>
  )
}

export default function DashboardPage() {
  const [report, setReport] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const stored = sessionStorage.getItem('report')
    if (!stored) {
      router.push('/')
      return
    }
    setReport(JSON.parse(stored))
  }, [router])

  if (!report) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-neutral-400 font-mono text-sm">
        Loading...
      </div>
    )
  }

  const r = report.report ?? report
  const sessionId = report.sessionId ?? r.sessionId ?? ''
  const rawGaps = r.gapResults ?? r.gaps ?? r.results ?? r.queryResults ?? []
  const normalizedGaps = (Array.isArray(rawGaps) ? rawGaps : []).map((g: any, i: number) => {
    const confidence = Number(g.confidence ?? g.confidenceScore ?? g.score ?? 0)
    const hasExplicitGapFlag =
      typeof g.gapFound === 'boolean' || typeof g.gap_found === 'boolean' || typeof g.isGap === 'boolean'
    const gapFound = hasExplicitGapFlag
      ? Boolean(g.gapFound ?? g.gap_found ?? g.isGap)
      : Boolean(g.gapDescription ?? g.gap_description) || confidence < 0.7

    return {
      id: g.id ?? g.queryId ?? g.query_id ?? i,
      queryId: g.queryId ?? g.query_id ?? '',
      queryText: g.queryText ?? g.query_text ?? '',
      queryType: g.queryType ?? g.query_type ?? 'comparative',
      claudeAnswer: g.claudeAnswer ?? g.claude_answer ?? g.answer ?? '',
      confidence,
      gapFound,
      gapDescription: g.gapDescription ?? g.gap_description ?? null,
      evidenceSnippet: g.evidenceSnippet ?? null,
      category: g.category ?? null,
      impact: g.impact ?? null,
    }
  })

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-6 py-10">

        {/* Top bar */}
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <div>
            <a href="/" className="text-xs font-mono text-neutral-600 hover:text-neutral-400 transition-colors">
              ← KASPARRO
            </a>
            <h1 className="text-xl font-mono text-neutral-300 mt-1">AI Representation Diagnostic</h1>
            <p className="text-sm text-neutral-500 mt-0.5">{r.storeUrl}</p>
          </div>
          <div className="flex items-center gap-2">
            <ExportButton report={r} sessionId={sessionId} />
            <button
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/report/${sessionId}`)
                alert('Report link copied!')
              }}
              className="text-xs font-mono border border-neutral-700 px-3 py-1.5 rounded hover:border-green-400 transition-colors"
            >
              Share Report →
            </button>
          </div>
        </div>

        {/* Score + stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <ScoreRing score={r.eligibilityScore ?? 0} />
          <StatCard label="Gaps Found" value={r.gapsFound ?? 0} unit="issues" />
          <StatCard
            label="Volatility"
            value={((r.inclusionVolatility ?? 0) * 100).toFixed(1)}
            unit="%"
          />
          <StatCard
            label="Revenue at Risk"
            value={`$${(r.revenueExposureLow ?? 0).toLocaleString()}`}
            unit="est. low"
          />
        </div>

        {/* Tabs */}
        <Tabs defaultValue="exec">
          <TabsList className="bg-neutral-100 border border-neutral-300 flex-wrap h-auto">
            <TabsTrigger value="exec" className="font-mono text-xs text-neutral-700 data-active:text-neutral-950">Executive Summary</TabsTrigger>
            <TabsTrigger value="gaps" className="font-mono text-xs text-neutral-700 data-active:text-neutral-950">Gap Analysis</TabsTrigger>
            <TabsTrigger value="actions" className="font-mono text-xs text-neutral-700 data-active:text-neutral-950">Action Plan</TabsTrigger>
            <TabsTrigger value="score" className="font-mono text-xs text-neutral-700 data-active:text-neutral-950">Score Breakdown</TabsTrigger>
            <TabsTrigger value="sku" className="font-mono text-xs text-neutral-700 data-active:text-neutral-950">SKU Visibility</TabsTrigger>
            <TabsTrigger value="simulator" className="font-mono text-xs text-neutral-700 data-active:text-neutral-950">Simulator</TabsTrigger>
          </TabsList>

          <TabsContent value="exec" className="mt-6">
            {r.executiveSummary ? (
              <ExecutiveSummary exec={r.executiveSummary} score={r.eligibilityScore ?? 0} />
            ) : (
              <div className="text-neutral-500 font-mono text-sm py-8 text-center">
                Executive summary not available — re-run the diagnostic to generate it.
              </div>
            )}
          </TabsContent>

          <TabsContent value="gaps" className="mt-6">
            <GapCards gaps={normalizedGaps} categories={r.gapCategories} />
          </TabsContent>

          <TabsContent value="actions" className="mt-6">
            <ActionPlan actions={r.actions ?? r.actionItems ?? []} />
          </TabsContent>

          <TabsContent value="score" className="mt-6">
            {r.scoreBreakdown ? (
              <ScoreBreakdown breakdown={r.scoreBreakdown} />
            ) : (
              <div className="text-neutral-500 font-mono text-sm py-8 text-center">
                Score breakdown not available — re-run the diagnostic to generate it.
              </div>
            )}
          </TabsContent>

          <TabsContent value="sku" className="mt-6">
            <SKUTable rows={r.skuVisibility ?? []} />
          </TabsContent>

          <TabsContent value="simulator" className="mt-6">
            <SimulatorPanel
              sessionId={sessionId}
              gaps={normalizedGaps}
            />
          </TabsContent>
        </Tabs>

      </div>
    </div>
  )
}
