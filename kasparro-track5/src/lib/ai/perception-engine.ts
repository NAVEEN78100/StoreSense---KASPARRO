import OpenAI from 'openai'
import { buildQueries } from './query-builder'
import { buildSystemPrompt, buildUserPrompt } from './prompts'
import type { StoreContext } from '../shopify/types'
import type { BuyerQuery, PerceptionResult, PerceptionEngineResult } from './types'

// ─── Clients ─────────────────────────────────────────────────────────────────

type ProviderConfig = {
  name: 'gemini' | 'groq' | 'cerebras'
  client: OpenAI
  models: string[]
}

const disabledModels = new Set<string>()

const geminiKey = process.env.GEMINI_API_KEY ?? ''
const groqKey = process.env.GROQ_API_KEY ?? ''
const cerebrasKey = process.env.CEREBRAS_API_KEY ?? ''

const providers: ProviderConfig[] = [
  ...(geminiKey
    ? [
        {
          name: 'gemini' as const,
          client: new OpenAI({
            apiKey: geminiKey,
            baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
          }),
          models: ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'],
        },
      ]
    : []),
  ...(groqKey
    ? [
        {
          name: 'groq' as const,
          client: new OpenAI({
            apiKey: groqKey,
            baseURL: 'https://api.groq.com/openai/v1',
          }),
          models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
        },
      ]
    : []),
  ...(cerebrasKey
    ? [
        {
          name: 'cerebras' as const,
          client: new OpenAI({
            apiKey: cerebrasKey,
            baseURL: 'https://api.cerebras.ai/v1',
          }),
          models: ['llama-3.3-70b'],
        },
      ]
    : []),
]

// ─── Constants ────────────────────────────────────────────────────────────────

const CONFIDENCE_JSON_REGEX = /CONFIDENCE_JSON:\s*(\{[\s\S]*?\})/

const HEDGE_WORDS = [
  'unclear',
  'not sure',
  "can't confirm",
  "doesn't specify",
  "i'm unable",
  'no information',
  'cannot confirm',
  'not specified',
  'not mentioned',
  'no details',
]

function isModelUnavailableError(e: { status?: number; message?: string; code?: string }): boolean {
  const msg = (e.message ?? '').toLowerCase()
  return (
    e.status === 404 ||
    e.code === 'model_not_found' ||
    msg.includes('model_not_found') ||
    msg.includes('decommissioned') ||
    msg.includes('no longer supported')
  )
}

// ─── Retry + concurrency helpers ──────────────────────────────────────────────

async function callWithRetry(
  client: OpenAI,
  model: string,
  messages: OpenAI.Chat.ChatCompletionMessageParam[],
  retries = 3,
): Promise<string> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const res = await client.chat.completions.create({
        model,
        messages,
        max_tokens: 600,
      })
      return res.choices[0].message.content ?? ''
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string; code?: string }
      if (isModelUnavailableError(e)) {
        throw err
      }
      const is429 = e?.status === 429 || e?.message?.includes('429')
      const isRetryable5xx = typeof e?.status === 'number' && e.status >= 500
      if (is429 && attempt < retries - 1) {
        const waitMatch = e.message?.match(/try again in (\d+\.?\d*)s/i)
        const requestedWaitMs = waitMatch
          ? parseFloat(waitMatch[1]) * 1000 + 500
          : (attempt + 1) * 7000
        if (requestedWaitMs > 5000) throw err
        await new Promise(r => setTimeout(r, requestedWaitMs))
        continue
      }
      if (isRetryable5xx && attempt < retries - 1) {
        await new Promise(r => setTimeout(r, (attempt + 1) * 1500))
        continue
      }
      throw err
    }
  }
  throw new Error('Max retries exceeded')
}

async function callAcrossProviders(
  messages: OpenAI.Chat.ChatCompletionMessageParam[],
): Promise<{ rawAnswer: string; provider: ProviderConfig['name']; model: string }> {
  if (providers.length === 0) {
    throw new Error('No LLM API keys configured')
  }

  const failures: string[] = []

  for (const provider of providers) {
    for (const model of provider.models) {
      const modelKey = `${provider.name}/${model}`
      if (disabledModels.has(modelKey)) continue

      try {
        const rawAnswer = await callWithRetry(provider.client, model, messages)
        return { rawAnswer, provider: provider.name, model }
      } catch (err: unknown) {
        const e = err as { status?: number; message?: string; code?: string }
        const msg = err instanceof Error ? err.message : 'unknown error'
        if (isModelUnavailableError(e)) {
          disabledModels.add(modelKey)
        }
        failures.push(`${modelKey}: ${msg}`)
      }
    }
  }

  throw new Error(failures.join(' | '))
}

async function runWithConcurrencyLimit<T>(
  tasks: Array<() => Promise<T>>,
  limit: number,
): Promise<T[]> {
  const results: T[] = new Array(tasks.length)
  const executing = new Set<Promise<void>>()

  for (let i = 0; i < tasks.length; i++) {
    const idx = i
    const p: Promise<void> = tasks[idx]().then(r => {
      results[idx] = r
    })
    executing.add(p)
    p.finally(() => executing.delete(p))
    if (executing.size >= limit) {
      await Promise.race(executing)
    }
  }
  await Promise.all(executing)
  return results
}

// ─── Gap classification ───────────────────────────────────────────────────────

type GapCategory =
  | 'catalog_ambiguity'
  | 'missing_constraint'
  | 'weak_differentiation'
  | 'policy_gap'
  | 'comparison_weakness'

function classifyCategory(gapDesc: string): GapCategory {
  const lower = gapDesc.toLowerCase()
  if (lower.includes('description') || lower.includes('ambiguous') || lower.includes('unclear')) {
    return 'catalog_ambiguity'
  }
  if (lower.includes('constraint') || lower.includes('suitable') || lower.includes('compatible')) {
    return 'missing_constraint'
  }
  if (lower.includes('compare') || lower.includes('better') || lower.includes('competitor')) {
    return 'comparison_weakness'
  }
  if (lower.includes('policy') || lower.includes('return') || lower.includes('shipping')) {
    return 'policy_gap'
  }
  return 'weak_differentiation'
}

function errorResult(query: BuyerQuery, msg: string): PerceptionResult {
  console.error('[PerceptionEngine Error]', query.id, msg)
  return {
    queryId: query.id,
    queryText: query.text,
    queryType: query.type,
    claudeAnswer: 'LLM temporarily unavailable',
    confidence: 0.5,
    gapFound: false,
    gapDescription: null,
    evidenceSnippet: null,
    hedges: [],
    category: null,
    impact: null,
    provider: 'none',
  }
}

// ─── Core query runner ────────────────────────────────────────────────────────

async function runSingleQuery(
  query: BuyerQuery,
  context: StoreContext,
): Promise<PerceptionResult> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: buildSystemPrompt(context) },
    { role: 'user', content: buildUserPrompt(query, context) },
  ]

  let rawAnswer = ''
  let usedProvider = 'unknown'

  try {
    const resolved = await callAcrossProviders(messages)
    rawAnswer = resolved.rawAnswer
    usedProvider = resolved.provider
  } catch (finalErr: unknown) {
    const msg = finalErr instanceof Error ? finalErr.message : 'All providers failed'
    return errorResult(query, msg)
  }

  // Parse CONFIDENCE_JSON block
  let confidence = 1.0
  let hedges: string[] = []
  let gaps: string[] = []
  let evidenceSnippet: string | null = null

  const jsonMatch = CONFIDENCE_JSON_REGEX.exec(rawAnswer)
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[1]) as {
        confidence?: number
        hedges?: string[]
        gaps?: string[]
        evidence?: string
      }
      confidence = typeof parsed.confidence === 'number' ? parsed.confidence : 1.0
      hedges = Array.isArray(parsed.hedges) ? parsed.hedges : []
      gaps = Array.isArray(parsed.gaps) ? parsed.gaps : []
      // Use evidence only if non-empty and not the default sentinel
      if (parsed.evidence && parsed.evidence !== 'NO_DATA' && parsed.evidence.trim().length > 3) {
        evidenceSnippet = parsed.evidence.trim()
      }
    } catch {
      // fall through to hedge scan
    }
  }

  if (!jsonMatch) {
    const lower = rawAnswer.toLowerCase()
    hedges = HEDGE_WORDS.filter(w => lower.includes(w))
    confidence = Math.max(0.1, 1.0 - hedges.length * 0.15)
  }

  confidence = Math.min(1.0, Math.max(0.0, confidence))

  const gapFound = confidence < 0.7 || hedges.length > 0
  const gapDescription =
    gaps[0] ?? (gapFound ? 'Insufficient catalog data to answer confidently' : null)

  const category: GapCategory | null = gapFound
    ? classifyCategory(gapDescription ?? rawAnswer)
    : null

  const impact: 'high' | 'medium' | 'low' =
    confidence < 0.4 ? 'high' : confidence < 0.65 ? 'medium' : 'low'

  const claudeAnswer = rawAnswer.replace(CONFIDENCE_JSON_REGEX, '').trim()

  return {
    queryId: query.id,
    queryText: query.text,
    queryType: query.type,
    claudeAnswer,
    confidence,
    gapFound,
    gapDescription,
    evidenceSnippet,
    hedges,
    category,
    impact,
    provider: usedProvider,
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function runPerceptionEngine(
  context: StoreContext,
): Promise<PerceptionEngineResult> {
  const startTime = Date.now()
  const queries = buildQueries(context)

  // Max 3 concurrent — respects free TPM limits on Gemini and Groq
  const results = await runWithConcurrencyLimit(
    queries.map(query => () => runSingleQuery(query, context)),
    3,
  )

  const gapsFound = results.filter(r => r.gapFound).length
  const avgConfidence = results.reduce((sum, r) => sum + r.confidence, 0) / results.length
  const providersUsed = [...new Set(results.map(r => r.provider).filter(Boolean))] as string[]

  return {
    results,
    totalQueries: queries.length,
    gapsFound,
    avgConfidence,
    durationMs: Date.now() - startTime,
    providersUsed,
  }
}
