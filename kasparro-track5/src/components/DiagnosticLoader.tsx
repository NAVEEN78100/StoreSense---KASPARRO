'use client'
import { useEffect, useState } from 'react'

const QUERY_LABELS = [
  'Simulating comparative buyer queries...',
  'Testing best-in-category positioning...',
  'Checking constraint-driven eligibility...',
  'Analyzing catalog ambiguity signals...',
  'Evaluating differentiation strength...',
  'Computing structural eligibility score...',
]

export default function DiagnosticLoader() {
  const [currentStep, setCurrentStep] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(p => {
        if (p >= 95) return p
        return p + Math.random() * 4
      })
      setCurrentStep(s => (s + 1) % QUERY_LABELS.length)
    }, 3500)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex flex-col items-center gap-6 py-12">
      <div className="w-full max-w-md">
        <div className="h-1 bg-neutral-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-400 transition-all duration-1000"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-4 text-sm text-neutral-400 font-mono">
          {QUERY_LABELS[currentStep]}
        </div>
        <div className="mt-1 text-xs text-neutral-600 font-mono">
          {Math.round(progress)}% complete
        </div>
      </div>
    </div>
  )
}
