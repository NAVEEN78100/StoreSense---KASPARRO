'use client'

interface ExecutiveSummaryProps {
  exec: {
    grade: 'Excellent' | 'Good' | 'Needs Work' | 'Critical'
    headline: string
    topIssue: string
    quickWins: string[]
    estimatedRecovery: number
    revenueRiskStatement: string
  }
  score: number
}

const GRADE_CONFIG: Record<string, { color: string; bg: string; border: string }> = {
  Excellent: { color: '#00ff87', bg: 'bg-green-950', border: 'border-green-800' },
  Good: { color: '#60a5fa', bg: 'bg-blue-950', border: 'border-blue-800' },
  'Needs Work': { color: '#f59e0b', bg: 'bg-amber-950', border: 'border-amber-800' },
  Critical: { color: '#ef4444', bg: 'bg-red-950', border: 'border-red-900' },
}

export default function ExecutiveSummary({ exec, score }: ExecutiveSummaryProps) {
  const cfg = GRADE_CONFIG[exec.grade] ?? GRADE_CONFIG['Needs Work']

  return (
    <div className="space-y-4">
      {/* Grade card */}
      <div className={`${cfg.bg} border ${cfg.border} rounded-lg p-5`}>
        <div className="flex items-center gap-4">
          <div
            className="shrink-0 w-14 h-14 rounded-full border-2 flex items-center justify-center text-sm font-mono font-bold"
            style={{ color: cfg.color, borderColor: cfg.color }}
          >
            {exec.grade === 'Excellent' ? 'A+' : exec.grade === 'Good' ? 'B' : exec.grade === 'Needs Work' ? 'C' : 'D'}
          </div>
          <div>
            <div className="text-xs font-mono uppercase tracking-wider mb-1" style={{ color: cfg.color }}>
              {exec.grade}
            </div>
            <p className="text-sm text-neutral-200 leading-snug">{exec.headline}</p>
          </div>
        </div>
      </div>

      {/* Top issue */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4">
        <div className="text-xs font-mono text-neutral-500 uppercase tracking-wider mb-2">Top Issue</div>
        <p className="text-sm text-neutral-300 leading-relaxed">{exec.topIssue}</p>
      </div>

      {/* Quick wins */}
      {exec.quickWins.length > 0 && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-5">
          <div className="text-xs font-mono text-neutral-400 uppercase tracking-wider mb-3">Priority Fixes</div>
          <ol className="space-y-2">
            {exec.quickWins.map((win, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-neutral-400">
                <span className="shrink-0 w-5 h-5 rounded-full bg-neutral-800 text-neutral-500 font-mono text-xs flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                {win}
              </li>
            ))}
          </ol>
          <div className="mt-4 text-xs font-mono text-green-400">
            ↑ Implementing all above could recover ~{exec.estimatedRecovery} score points
          </div>
        </div>
      )}

      {/* Revenue risk */}
      <div className="bg-neutral-900 border border-amber-900 rounded-lg p-4">
        <div className="text-xs font-mono text-amber-400 uppercase tracking-wider mb-2">Revenue Risk</div>
        <p className="text-sm text-neutral-400 leading-relaxed">{exec.revenueRiskStatement}</p>
      </div>
    </div>
  )
}
