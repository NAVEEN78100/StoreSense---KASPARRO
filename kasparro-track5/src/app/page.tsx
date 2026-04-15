'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import DiagnosticLoader from '@/components/DiagnosticLoader'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

export default function Home() {
  const [storeUrl, setStoreUrl] = useState('')
  const [storefrontToken, setStorefrontToken] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const isLoading = status === 'loading'
  const [errorMsg, setErrorMsg] = useState('')
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!storeUrl.trim() || !storefrontToken.trim()) return
    setStatus('loading')
    setErrorMsg('')
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeUrl, storefrontToken }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        setErrorMsg(data.error ?? 'Analysis failed')
        setStatus('error')
        return
      }
      sessionStorage.setItem('report', JSON.stringify(data))
      router.push('/dashboard')
    } catch (e: any) {
      setErrorMsg(e.message ?? 'Network error')
      setStatus('error')
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      {/* Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-neutral-900">
        <div>
          <span className="font-mono text-sm font-bold tracking-[0.2em] text-white">KASPARRO</span>
          <span className="ml-3 text-xs text-neutral-600 font-mono">AI Revenue Diagnostic</span>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg">
          {status === 'loading' ? (
            <DiagnosticLoader />
          ) : (
            <>
              <div className="mb-10 text-center">
                <h1 className="text-4xl font-bold tracking-tight mb-3 leading-tight">
                  How does AI see<br />
                  <span style={{ color: '#00ff87' }}>your store?</span>
                </h1>
                <p className="text-neutral-400 text-sm leading-relaxed max-w-sm mx-auto">
                  Simulate 18 AI buyer queries against your Shopify catalog. Get a{' '}
                  <span className="text-neutral-200 font-medium">Structural Eligibility Score</span>{' '}
                  in under 30 seconds.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <input
                    id="storeUrl"
                    type="text"
                    value={storeUrl}
                    onChange={e => setStoreUrl(e.target.value)}
                    placeholder="yourstore.myshopify.com"
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-neutral-200 font-mono placeholder:text-neutral-600 focus:outline-none focus:border-green-500 transition-colors"
                    disabled={isLoading}
                    required
                  />
                </div>
                <div className="relative">
                  <input
                    id="storefrontToken"
                    type="password"
                    value={storefrontToken}
                    onChange={e => setStorefrontToken(e.target.value)}
                    placeholder="Storefront API token"
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-neutral-200 font-mono placeholder:text-neutral-600 focus:outline-none focus:border-green-500 transition-colors"
                    disabled={isLoading}
                    required
                  />
                  <Dialog>
                    <DialogTrigger
                      render={
                        <button
                          type="button"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-500 hover:text-green-400 font-mono transition-colors"
                        />
                      }
                    >
                      How to get this →
                    </DialogTrigger>
                    <DialogContent className="bg-neutral-950 border border-neutral-800 text-white max-w-md">
                      <DialogHeader>
                        <DialogTitle className="font-mono text-sm text-neutral-200">
                          Getting your Storefront API token
                        </DialogTitle>
                      </DialogHeader>
                      <ol className="space-y-3 mt-2">
                        {[
                          'Go to Shopify Admin → Settings → Apps and sales channels',
                          'Click "Develop apps" → Create an app',
                          'Under Storefront API, enable: unauthenticated_read_product_listings, unauthenticated_read_product_tags',
                          'Copy the Storefront API access token',
                        ].map((step, i) => (
                          <li key={i} className="flex items-start gap-3 text-sm text-neutral-400">
                            <span className="shrink-0 w-5 h-5 rounded-full bg-neutral-800 text-neutral-500 font-mono text-xs flex items-center justify-center mt-0.5">
                              {i + 1}
                            </span>
                            {step}
                          </li>
                        ))}
                      </ol>
                    </DialogContent>
                  </Dialog>
                </div>

                {status === 'error' && errorMsg && (
                  <div className="text-xs text-red-400 font-mono bg-red-950 border border-red-900 rounded-lg px-3 py-2">
                    ✗ {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!storeUrl.trim() || !storefrontToken.trim()}
                  className="w-full py-3 rounded-lg font-mono text-sm font-bold transition-all bg-neutral-800 hover:bg-green-400 hover:text-black disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-neutral-800 disabled:hover:text-white"
                >
                  Run Diagnostic
                </button>

                <div className="flex items-center justify-center gap-4 text-xs text-neutral-600 font-mono">
                  <span>18 AI queries</span>
                  <span>·</span>
                  <span>Free</span>
                  <span>·</span>
                  <span>No account required</span>
                </div>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
