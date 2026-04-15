'use client'
import { useState } from 'react'
import Link from 'next/link'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      setSent(true)
    } catch (e: any) {
      setError(e.message ?? 'Network error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="font-mono text-sm font-bold tracking-[0.2em] text-white mb-1">KASPARRO</div>
          <h1 className="text-2xl font-bold">Reset password</h1>
          <p className="text-neutral-500 text-sm mt-1">We'll send a reset link to your email</p>
        </div>

        {sent ? (
          <div className="text-center space-y-4">
            <div className="text-3xl">📬</div>
            <div className="text-sm text-neutral-300 font-mono">
              Check your email for a reset link.
            </div>
            <div className="text-xs text-neutral-600 font-mono">
              Expires in 1 hour.
            </div>
            <Link href="/login" className="text-xs text-green-400 hover:text-green-300 font-mono transition-colors block mt-4">
              ← Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Your email address"
              required
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm font-mono placeholder:text-neutral-600 focus:outline-none focus:border-green-500 transition-colors"
            />
            {error && (
              <div className="text-xs text-red-400 font-mono bg-red-950 border border-red-900 rounded px-3 py-2">
                ✗ {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg font-mono text-sm font-bold transition-all bg-neutral-800 hover:bg-green-400 hover:text-black disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send reset link'}
            </button>
            <div className="text-center">
              <Link href="/login" className="text-xs text-neutral-600 hover:text-neutral-400 font-mono transition-colors">
                ← Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
