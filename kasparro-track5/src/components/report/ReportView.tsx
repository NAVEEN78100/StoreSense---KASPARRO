const IMPACT_COLORS: Record<string, string> = {
  high: 'text-red-400',
  medium: 'text-amber-400',
  low: 'text-neutral-500',
}

const CATEGORY_LABELS: Record<string, string> = {
  catalog_ambiguity: 'Catalog Ambiguity',
  missing_constraint: 'Missing Constraints',
  comparison_weakness: 'Comparison Weakness',
  policy_gap: 'Policy Gap',
  weak_differentiation: 'Weak Differentiation',
}

export default function ReportView({
  session,
  gaps,
  actions,
}: {
  session: any
  gaps: any[]
  actions: any[]
}) {
  const scoreColor =
    session.eligibilityScore < 40
      ? '#ef4444'
      : session.eligibilityScore < 65
      ? '#f59e0b'
      : '#00ff87'

  const gapOnly = gaps.filter(g => g.gapFound)

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <div className="text-xs font-mono text-neutral-500 uppercase tracking-wider mb-2">
            AI Representation Diagnostic —{' '}
            {new Date(session.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </div>
          <h1 className="text-2xl font-bold">{session.storeUrl}</h1>
        </div>

        {/* Score banner */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6 flex items-center gap-6">
          <div className="text-5xl font-bold font-mono" style={{ color: scoreColor }}>
            {session.eligibilityScore ?? 'N/A'}
          </div>
          <div>
            <div className="text-sm text-neutral-400">Structural Eligibility Score</div>
            <div className="text-xs text-neutral-600 mt-1">
              {session.gapsFound ?? 0} gaps found across {session.totalQueries ?? 18} AI buyer queries
            </div>
            <div className="w-40 h-1 bg-neutral-800 rounded-full mt-3">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${session.eligibilityScore ?? 0}%`,
                  backgroundColor: scoreColor,
                }}
              />
            </div>
          </div>
        </div>

        {/* Gap list */}
        {gapOnly.length > 0 && (
          <div className="mb-8">
            <h2 className="text-sm font-mono uppercase tracking-wider text-neutral-500 mb-4">
              Detected Gaps ({gapOnly.length})
            </h2>
            <div className="space-y-3">
              {gapOnly.map((gap, i) => (
                <div key={gap.id ?? i} className="bg-neutral-900 border border-neutral-800 rounded-lg p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="text-xs font-mono text-neutral-500">
                      {CATEGORY_LABELS[gap.category] ?? gap.category}
                    </span>
                    <span className={`text-xs font-mono ${IMPACT_COLORS[gap.impact ?? 'low']}`}>
                      {gap.impact ?? 'low'} impact
                    </span>
                  </div>
                  <div className="text-sm text-neutral-300 font-medium mb-1">"{gap.queryText}"</div>
                  {gap.gapDescription && (
                    <div className="text-xs text-red-400 font-mono mt-1">↳ {gap.gapDescription}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action plan */}
        {actions.length > 0 && (
          <div className="mb-10">
            <h2 className="text-sm font-mono uppercase tracking-wider text-neutral-500 mb-4">
              Action Plan ({actions.length} fixes)
            </h2>
            <div className="space-y-3">
              {actions.map((action, i) => (
                <div key={action.id ?? i} className="bg-neutral-900 border border-neutral-800 rounded-lg p-4 flex gap-4">
                  <div className="shrink-0 w-7 h-7 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-xs font-mono text-neutral-400">
                    {action.priority}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-neutral-500">
                        {action.category?.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs font-mono text-green-400 ml-auto">
                        +{action.scoreDeltaEstimate} pts
                      </span>
                    </div>
                    <div className="text-sm text-neutral-200">{action.problem}</div>
                    <div className="text-xs text-neutral-400 border-l-2 border-neutral-700 pl-2 mt-2">
                      {action.suggestedFix}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="mt-10 text-center">
          <a
            href="/"
            className="text-sm font-mono text-green-400 hover:text-green-300 border border-green-900 hover:border-green-400 px-4 py-2 rounded transition-colors inline-block"
          >
            Run diagnostic for your own store →
          </a>
        </div>
      </div>
    </div>
  )
}
