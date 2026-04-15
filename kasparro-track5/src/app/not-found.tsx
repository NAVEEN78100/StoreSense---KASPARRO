import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">
      <div className="text-center">
        <div className="text-xs font-mono text-neutral-600 mb-2 uppercase tracking-widest">404</div>
        <div className="text-neutral-400 text-sm mb-6">Report or page not found.</div>
        <Link
          href="/"
          className="text-xs font-mono text-green-400 hover:text-green-300 border border-green-900 hover:border-green-400 px-4 py-2 rounded transition-colors inline-block"
        >
          ← Run a new diagnostic
        </Link>
      </div>
    </div>
  )
}
