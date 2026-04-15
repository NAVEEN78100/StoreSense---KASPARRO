'use client'

interface ScoreBreakdownProps {
  breakdown: {
    coverageScore: number
    confidenceScore: number
    gapFreeBonus: number
    totalScore: number
    gapRate: number
    avgConfidencePct: number
    categoryImpacts: Array<{ category: string; label: string; count: number; scorePenalty: number }>
    formulaExplainer: string
  }
}

export default function ScoreBreakdown({ breakdown }: ScoreBreakdownProps) {
  const { coverageScore, confidenceScore, gapFreeBonus, totalScore, formulaExplainer, categoryImpacts, gapRate, avgConfidencePct } = breakdown

  const bars = [
    { label: 'Coverage Score', value: coverageScore, max: 60, color: '#00ff87', desc: `${(100 - gapRate * 100).toFixed(0)}% of queries fully answerable` },
    { label: 'Confidence Score', value: confidenceScore, max: 40, color: '#60a5fa', desc: `Avg ${avgConfidencePct}% AI certainty across all queries` },
    { label: 'Gap-Free Bonus', value: gapFreeBonus, max: 5, color: '#a78bfa', desc: gapFreeBonus > 0 ? 'Awarded for zero-gap diagnostic' : 'Requires zero gaps to unlock' },
  ]

  return (
    <div className="space-y-4">
      {/* Score bars */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-5 space-y-5">
        <h3 className="text-xs font-mono text-neutral-400 uppercase tracking-wider">How Your Score is Built</h3>
        {bars.map(bar => (
          <div key={bar.label}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono text-neutral-300">{bar.label}</span>
              <span className="text-xs font-mono" style={{ color: bar.color }}>
                {bar.value} / {bar.max}
              </span>
            </div>
            <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${(bar.value / bar.max) * 100}%`, backgroundColor: bar.color }}
              />
            </div>
            <div className="text-xs text-neutral-600 mt-1">{bar.desc}</div>
          </div>
        ))}

        <div className="pt-3 border-t border-neutral-800 flex items-center justify-between">
          <span className="text-sm font-mono text-neutral-400">Total Eligibility Score</span>
          <span className="text-2xl font-bold font-mono text-white">{totalScore} <span className="text-sm text-neutral-500">/ 100</span></span>
        </div>
      </div>

      {/* Formula explainer */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4">
        <div className="text-xs font-mono text-neutral-500 uppercase tracking-wider mb-2">Formula</div>
        <p className="text-xs text-neutral-400 leading-relaxed">{formulaExplainer}</p>
      </div>

      {/* Category impacts */}
      {categoryImpacts.length > 0 && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-5">
          <div className="text-xs font-mono text-neutral-400 uppercase tracking-wider mb-4">Gap Category Impact</div>
          <div className="space-y-3">
            {categoryImpacts.map(impact => (
              <div key={impact.category} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono text-neutral-300">{impact.label}</span>
                    <span className="text-xs font-mono text-red-400">−{impact.scorePenalty} pts</span>
                  </div>
                  <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-red-500 transition-all duration-700"
                      style={{ width: `${Math.min(100, impact.scorePenalty * 7)}%` }}
                    />
                  </div>
                  <div className="text-xs text-neutral-600 mt-0.5">{impact.count} affected quer{impact.count === 1 ? 'y' : 'ies'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
