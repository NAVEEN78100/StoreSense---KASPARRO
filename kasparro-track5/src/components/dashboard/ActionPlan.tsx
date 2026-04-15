'use client'
import { useState } from 'react'

const IMPACT_COLORS: Record<string, string> = {
  high: 'text-red-400 border-red-800 bg-red-950',
  medium: 'text-amber-400 border-amber-800 bg-amber-950',
  low: 'text-neutral-400 border-neutral-700 bg-neutral-900',
}

export default function ActionPlan({ actions }: { actions: any[] }) {
  const [copied, setCopied] = useState<number | null>(null)

  if (!actions?.length) {
    return (
      <div className="text-center py-12 text-neutral-500 font-mono text-sm">
        ✓ No action items — store is well optimised!
      </div>
    )
  }

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(idx)
      setTimeout(() => setCopied(null), 2000)
    })
  }

  return (
    <div className="space-y-3">
      {actions.map((action: any, i: number) => (
        <div key={action.id ?? i} className="bg-neutral-900 border border-neutral-800 rounded-lg p-5">
          <div className="flex items-start gap-4">
            <div className="shrink-0 w-8 h-8 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-sm font-mono text-neutral-400">
              {action.priority}
            </div>

            <div className="flex-1 min-w-0">
              {/* Header row */}
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-xs font-mono text-neutral-500 uppercase tracking-wider">
                  {action.category?.replace(/_/g, ' ')}
                </span>
                <span
                  className={`text-xs font-mono px-2 py-0.5 rounded border ${IMPACT_COLORS[action.impact ?? 'low']}`}
                >
                  {action.impact}
                </span>
                <span className="text-xs font-mono text-green-400 ml-auto">
                  +{action.scoreDeltaEstimate} pts
                </span>
              </div>

              {/* Problem */}
              <div className="text-sm font-medium text-neutral-200 mb-1">{action.problem}</div>

              {/* Suggested fix */}
              <div className="text-sm text-neutral-400 leading-relaxed border-l-2 border-neutral-700 pl-3 mt-2 mb-4">
                {action.suggestedFix}
              </div>

              {/* Merchant copy — ready to paste */}
              {action.merchantCopy && (
                <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono text-neutral-500 uppercase tracking-wider">
                      📋 Ready-to-paste copy template
                    </span>
                    <button
                      onClick={() => copyToClipboard(action.merchantCopy, i)}
                      className="text-xs font-mono text-neutral-400 hover:text-green-400 transition-colors border border-neutral-700 hover:border-green-600 px-2 py-1 rounded"
                    >
                      {copied === i ? '✓ Copied!' : 'Copy'}
                    </button>
                  </div>
                  <pre className="text-xs text-neutral-300 whitespace-pre-wrap leading-relaxed font-mono">
                    {action.merchantCopy}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
