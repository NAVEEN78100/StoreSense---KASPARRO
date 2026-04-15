interface CacheEntry {
  report: any
  cachedAt: number
}

const cache = new Map<string, CacheEntry>()
const TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

export function setCachedReport(catalogHash: string, report: any) {
  cache.set(catalogHash, { report, cachedAt: Date.now() })
}

export function getCachedReport(catalogHash: string): any | null {
  const entry = cache.get(catalogHash)
  if (!entry) return null
  if (Date.now() - entry.cachedAt > TTL_MS) {
    cache.delete(catalogHash)
    return null
  }
  return entry.report
}
