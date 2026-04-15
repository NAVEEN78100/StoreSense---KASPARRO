'use client'
import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

function ResetPasswordForm() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') ?? ''

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) { setError('Password must be at least 8 characters'); return }
    if (password !== confirm) { setError('Passwords do not match'); return }
    if (!token) { setError('Missing reset token'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json()
      if (!res.ok || data.error) { setError(data.error ?? 'Failed to reset password'); return }
      setDone(true)
      setTimeout(() => router.push('/login'), 2000)
    } catch (e: any) {
      setError(e.message ?? 'Network error')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="text-center space-y-3">
        <div className="text-3xl">✓</div>
        <div className="text-sm text-green-400 font-mono">Password updated! Redirecting...</div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input
        type="password"
        value={password}
        onChange={e => setPassword(e.target.value)}
        placeholder="New password (min 8 chars)"
        required
        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm font-mono placeholder:text-neutral-600 focus:outline-none focus:border-green-500 transition-colors"
      />
      <input
        type="password"
        value={confirm}
        onChange={e => setConfirm(e.target.value)}
        placeholder="Confirm password"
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
        {loading ? 'Updating...' : 'Update password'}
      </button>
      <div className="text-center">
        <Link href="/login" className="text-xs text-neutral-600 hover:text-neutral-400 font-mono transition-colors">
          ← Back to sign in
        </Link>
      </div>
    </form>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="font-mono text-sm font-bold tracking-[0.2em] text-white mb-1">KASPARRO</div>
          <h1 className="text-2xl font-bold">New password</h1>
          <p className="text-neutral-500 text-sm mt-1">Enter your new password below</p>
        </div>
        <Suspense fallback={<div className="text-neutral-500 text-sm font-mono text-center">Loading...</div>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  )
}
