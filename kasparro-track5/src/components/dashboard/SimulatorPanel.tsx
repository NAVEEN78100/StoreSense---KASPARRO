'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'

export default function SimulatorPanel({
  sessionId,
  gaps,
}: {
  sessionId: string
  gaps: any[]
}) {
  const gapOnly = gaps?.filter((g: any) => g.gapFound) ?? []
  const [selectedIdx, setSelectedIdx] = useState(0)
  const selectedGap = gapOnly[selectedIdx] ?? null
  const [proposedFix, setProposedFix] = useState('')
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const runSim = async () => {
    if (!selectedGap || !proposedFix.trim()) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: selectedGap.queryText,
          originalProductText: selectedGap.claudeAnswer,
          proposedFixText: proposedFix,
          queryType: selectedGap.queryType,
        }),
      })
      if (!res.ok) throw new Error(await res.text())
      setResult(await res.json())
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  if (gapOnly.length === 0) {
    return (
      <div className="text-center py-12 text-neutral-500 font-mono text-sm">
        No gaps to simulate — run the diagnostic to generate gaps first.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-5">
        <h3 className="text-sm font-mono text-neutral-400 uppercase tracking-wider mb-1">
          Before / After Simulator
        </h3>
        <p className="text-xs text-neutral-600 mb-4">
          Paste an improved product description below to see how an AI shopping agent's response changes.
        </p>

        {/* Gap selector */}
        <div className="mb-4">
          <label className="text-xs text-neutral-500 font-mono block mb-2">SELECT GAP TO FIX</label>
          <select
            className="w-full bg-neutral-800 border border-neutral-700 rounded px-3 py-2 text-sm text-neutral-300 font-mono"
            onChange={e => { setSelectedIdx(parseInt(e.target.value)); setResult(null) }}
          >
            {gapOnly.map((g: any, i: number) => (
              <option key={i} value={i}>
                [{g.category?.replace(/_/g, ' ') ?? 'gap'}] {g.queryText?.slice(0, 55)}...
              </option>
            ))}
          </select>
        </div>

        {/* Current gap details */}
        {selectedGap && (
          <div className="mb-4 p-3 bg-neutral-800 border border-neutral-700 rounded text-xs font-mono text-neutral-500 space-y-1">
            <div><span className="text-neutral-600">Query:</span> {selectedGap.queryText}</div>
            {selectedGap.gapDescription && (
              <div><span className="text-neutral-600">Gap:</span> <span className="text-red-400">{selectedGap.gapDescription}</span></div>
            )}
            {selectedGap.evidenceSnippet && (
              <div><span className="text-neutral-600">Current evidence:</span> "{selectedGap.evidenceSnippet}"</div>
            )}
          </div>
        )}

        {/* Proposed fix input */}
        <div className="mb-4">
          <label className="text-xs text-neutral-500 font-mono block mb-2">
            PROPOSED FIX (paste improved product description)
          </label>
          <textarea
            className="w-full bg-neutral-800 border border-neutral-700 rounded px-3 py-2 text-sm text-neutral-300 h-32 resize-none font-mono"
            placeholder="Paste your improved product description or attribute additions here..."
            value={proposedFix}
            onChange={e => setProposedFix(e.target.value)}
          />
          <div className="text-xs text-neutral-600 mt-1">{proposedFix.length} chars — aim for 120+ with specific attributes</div>
        </div>

        <Button
          onClick={runSim}
          disabled={loading || !proposedFix.trim()}
          className="bg-green-500 hover:bg-green-400 text-black font-mono text-sm"
        >
          {loading ? 'Simulating...' : 'Simulate Fix →'}
        </Button>

        {error && <div className="mt-3 text-xs text-red-400 font-mono">{error}</div>}
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Weak fix warning */}
          {result.weakFixWarning && (
            <div className="bg-amber-950 border border-amber-800 rounded-lg px-4 py-3 text-xs font-mono text-amber-300">
              ⚠ {result.weakFixWarning}
            </div>
          )}

          {/* Before / After answers */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-neutral-900 border border-red-900 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono text-red-400 uppercase tracking-wider">Before Fix</span>
                <span className="text-xs font-mono text-neutral-500">
                  {(result.originalConfidence * 100).toFixed(0)}% confidence
                </span>
              </div>
              <p className="text-sm text-neutral-400 leading-relaxed">{result.originalAnswer}</p>
            </div>
            <div className="bg-neutral-900 border border-green-900 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono text-green-400 uppercase tracking-wider">After Fix</span>
                <span className="text-xs font-mono text-neutral-500">
                  {(result.fixedConfidence * 100).toFixed(0)}% confidence
                </span>
              </div>
              <p className="text-sm text-neutral-400 leading-relaxed">{result.fixedAnswer}</p>
            </div>
          </div>

          {/* Delta + reasons */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-neutral-500">Score delta:</span>
              <span
                className={`text-lg font-bold font-mono ${result.scoreDelta >= 0 ? 'text-green-400' : 'text-red-400'}`}
              >
                {result.scoreDelta >= 0 ? '+' : ''}{result.scoreDelta} pts
              </span>
              {result.improved && (
                <span className="text-xs text-green-400 font-mono ml-2">
                  ✓ Structural eligibility improved
                </span>
              )}
            </div>

            {/* Improvement reasons */}
            {result.improvementReasons?.length > 0 && (
              <div>
                <div className="text-xs font-mono text-neutral-500 uppercase tracking-wider mb-2">Diagnostic Breakdown</div>
                <ul className="space-y-1">
                  {result.improvementReasons.map((reason: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-neutral-400">
                      <span className="text-neutral-600 shrink-0">→</span>
                      {reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
