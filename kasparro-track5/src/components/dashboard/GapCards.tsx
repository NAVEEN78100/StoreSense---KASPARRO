'use client'
import { Badge } from '@/components/ui/badge'

const IMPACT_COLORS: Record<string, string> = {
  high: 'bg-red-900 text-red-300 border-red-800',
  medium: 'bg-amber-900 text-amber-300 border-amber-800',
  low: 'bg-neutral-800 text-neutral-400 border-neutral-700',
}

const CATEGORY_LABELS: Record<string, string> = {
  catalog_ambiguity: 'Catalog Ambiguity',
  missing_constraint: 'Missing Constraints',
  comparison_weakness: 'Comparison Weakness',
  policy_gap: 'Policy Gap',
  weak_differentiation: 'Weak Differentiation',
}

export default function GapCards({ gaps, categories }: { gaps: any[]; categories?: any[] }) {
  const gapOnly = gaps.filter((g: any) => g.gapFound)

  if (gapOnly.length === 0) {
    return (
      <div className="text-center py-12 text-neutral-500 font-mono text-sm">
        ✓ No gaps detected. Your store has strong AI representation.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {gapOnly.map((gap: any, i: number) => (
        <div key={gap.id ?? i} className="bg-neutral-900 border border-neutral-800 rounded-lg p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-neutral-500 font-mono">
                  {CATEGORY_LABELS[gap.category] ?? gap.category}
                </span>
                <span className="text-neutral-700">·</span>
                <span className="text-xs text-neutral-600 font-mono">
                  {gap.queryType?.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="text-sm text-neutral-300 font-medium mb-2">"{gap.queryText}"</div>

              <div className="text-xs text-neutral-500 leading-relaxed">
                {gap.claudeAnswer?.slice(0, 220)}
                {(gap.claudeAnswer?.length ?? 0) > 220 ? '...' : ''}
              </div>

              {/* Evidence snippet — what the AI cited (or didn't find) */}
              {gap.evidenceSnippet && (
                <div className="mt-2 px-3 py-2 bg-neutral-800 border border-neutral-700 rounded text-xs font-mono text-neutral-400 leading-relaxed">
                  <span className="text-neutral-600 mr-1">Evidence:</span>
                  "{gap.evidenceSnippet}"
                </div>
              )}

              {gap.gapDescription && (
                <div className="mt-2 text-xs text-red-400 font-mono">
                  ↳ Gap: {gap.gapDescription}
                </div>
              )}
            </div>

            <div className="flex flex-col items-end gap-2 shrink-0">
              <Badge className={`text-xs border ${IMPACT_COLORS[gap.impact ?? 'low']}`}>
                {gap.impact ?? 'low'}
              </Badge>
              <div className="text-right">
                <div className="text-xs text-neutral-600 mb-1">confidence</div>
                <div className="w-16 h-1.5 bg-neutral-800 rounded-full">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(gap.confidence ?? 0) * 100}%`,
                      backgroundColor:
                        gap.confidence < 0.4 ? '#ef4444' : gap.confidence < 0.7 ? '#f59e0b' : '#00ff87',
                    }}
                  />
                </div>
                <div className="text-xs text-neutral-500 font-mono mt-0.5">
                  {((gap.confidence ?? 0) * 100).toFixed(0)}%
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
