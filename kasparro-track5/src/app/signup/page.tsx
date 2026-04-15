'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignupPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        setError(data.error ?? 'Registration failed')
        return
      }
      router.push('/login')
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
          <h1 className="text-2xl font-bold">Create account</h1>
          <p className="text-neutral-500 text-sm mt-1">Save and track your diagnostic reports</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Name (optional)"
            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm font-mono placeholder:text-neutral-600 focus:outline-none focus:border-green-500 transition-colors"
          />
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Email"
            required
            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm font-mono placeholder:text-neutral-600 focus:outline-none focus:border-green-500 transition-colors"
          />
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Password (min 8 chars)"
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
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-neutral-600 font-mono">
          Already have an account?{' '}
          <Link href="/login" className="text-green-400 hover:text-green-300 transition-colors">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  )
}
