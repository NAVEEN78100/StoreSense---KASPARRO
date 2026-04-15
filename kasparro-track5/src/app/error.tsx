'use client'
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">
      <div className="text-center">
        <div className="text-xs font-mono text-red-400 mb-2 uppercase tracking-wider">
          DIAGNOSTIC ERROR
        </div>
        <div className="text-neutral-400 text-sm mb-6 max-w-xs">{error.message}</div>
        <button
          onClick={reset}
          className="text-xs font-mono border border-neutral-700 px-4 py-2 rounded hover:border-green-400 hover:text-green-400 transition-colors"
        >
          Try again
        </button>
      </div>
    </div>
  )
}
