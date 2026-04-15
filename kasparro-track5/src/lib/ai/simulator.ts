import OpenAI from 'openai'

// ─── Provider chain (mirrors perception-engine) ───────────────────────────────

const geminiKey = process.env.GEMINI_API_KEY ?? ''
const groqKey = process.env.GROQ_API_KEY ?? ''
const cerebrasKey = process.env.CEREBRAS_API_KEY ?? ''

const simProviders = [
  ...(geminiKey
    ? [
        {
          client: new OpenAI({
            apiKey: geminiKey,
            baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
          }),
          models: ['gemini-2.0-flash', 'gemini-1.5-flash'],
        },
      ]
    : []),
  ...(groqKey
    ? [
        {
          client: new OpenAI({ apiKey: groqKey, baseURL: 'https://api.groq.com/openai/v1' }),
          models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
        },
      ]
    : []),
  ...(cerebrasKey
    ? [
        {
          client: new OpenAI({ apiKey: cerebrasKey, baseURL: 'https://api.cerebras.ai/v1' }),
          models: ['llama-3.3-70b'],
        },
      ]
    : []),
]

const SIM_SYSTEM = `You are an AI shopping assistant. Answer buyer queries using ONLY the product information provided.
When uncertain, use hedge phrases. Always end your response with:
CONFIDENCE_JSON: {"confidence": 0.0-1.0, "hedges": [], "gaps": [], "evidence": "<key quote or NO_DATA>"}`

async function callSim(messages: OpenAI.Chat.ChatCompletionMessageParam[]): Promise<string> {
  const failures: string[] = []
  for (const p of simProviders) {
    for (const model of p.models) {
      try {
        const res = await p.client.chat.completions.create({ model, messages, max_tokens: 400 })
        return res.choices[0].message.content ?? ''
      } catch (err: unknown) {
        failures.push(model + ': ' + (err instanceof Error ? err.message : 'error'))
      }
    }
  }
  throw new Error('All simulator providers failed: ' + failures.join(' | '))
}

// ─── Parsing ──────────────────────────────────────────────────────────────────

const CONF_RE = /CONFIDENCE_JSON:\s*(\{[\s\S]*?\})/

function parseJson(text: string): { confidence: number; hedges: string[]; gaps: string[] } {
  const m = CONF_RE.exec(text)
  if (m) {
    try {
      const p = JSON.parse(m[1])
      return {
        confidence: typeof p.confidence === 'number' ? p.confidence : 0.5,
        hedges: Array.isArray(p.hedges) ? p.hedges : [],
        gaps: Array.isArray(p.gaps) ? p.gaps : [],
      }
    } catch {/* fallthrough */}
  }
  const HEDGE_WORDS = ['unclear', 'not sure', "can't confirm", "doesn't specify", 'no information']
  const hedges = HEDGE_WORDS.filter(w => text.toLowerCase().includes(w))
  return { confidence: Math.max(0.1, 1.0 - hedges.length * 0.15), hedges, gaps: [] }
}

function stripJson(text: string): string {
  return text.replace(/CONFIDENCE_JSON:[\s\S]*$/, '').trim()
}

// ─── Weak-fix detection ───────────────────────────────────────────────────────

const GENERIC_PHRASES = [
  'great product', 'buy now', 'high quality', 'best product', 'check it out', 'amazing',
]

function detectWeakFix(fixText: string): string | null {
  if (fixText.trim().length < 80) {
    return 'Proposed fix is too short (< 80 chars). Add specific attributes, use-cases, or comparisons.'
  }
  const lower = fixText.toLowerCase()
  const matched = GENERIC_PHRASES.filter(p => lower.includes(p))
  if (matched.length >= 2) {
    return `Fix contains generic marketing language ("${matched.join('", "')}"]. Use specific facts instead.`
  }
  return null
}

// ─── Improvement reason builder ───────────────────────────────────────────────

function buildImprovementReasons(
  beforeHedges: string[],
  afterHedges: string[],
  beforeGaps: string[],
  afterGaps: string[],
  beforeConf: number,
  afterConf: number,
): string[] {
  const reasons: string[] = []
  const resolvedHedges = beforeHedges.filter(h => !afterHedges.includes(h))
  const resolvedGaps = beforeGaps.filter(g => !afterGaps.some(ag => ag.includes(g.slice(0, 20))))

  if (resolvedHedges.length > 0) {
    reasons.push(`Eliminated uncertainty phrases: "${resolvedHedges.join('", "')}"`)
  }
  if (resolvedGaps.length > 0) {
    reasons.push(`Closed catalog gaps: ${resolvedGaps.map(g => `"${g}"`).join(', ')}`)
  }
  if (afterConf > beforeConf + 0.25) {
    reasons.push('Significant structural improvement — AI can now confidently surface this product')
  } else if (afterConf > beforeConf + 0.1) {
    reasons.push('Moderate improvement — more catalog data allows partial query resolution')
  } else if (afterConf > beforeConf) {
    reasons.push('Marginal improvement — fix adds context but core gaps remain')
  } else if (afterConf <= beforeConf) {
    reasons.push('No measurable improvement — proposed fix does not address the detected gap')
  }
  return reasons
}

// ─── Public API ───────────────────────────────────────────────────────────────

export interface SimulationResult {
  queryText: string
  originalAnswer: string
  fixedAnswer: string
  originalConfidence: number
  fixedConfidence: number
  scoreDelta: number
  improved: boolean
  /** Structured explanations of what changed */
  improvementReasons: string[]
  /** Non-null if proposed fix is detected to be weak/generic */
  weakFixWarning: string | null
}

export async function runSimulation(
  queryText: string,
  originalProductText: string,
  proposedFixText: string,
  queryType: string,
): Promise<SimulationResult> {
  const weakFixWarning = detectWeakFix(proposedFixText)

  const makeMessages = (
    productText: string,
  ): OpenAI.Chat.ChatCompletionMessageParam[] => [
    { role: 'system', content: SIM_SYSTEM },
    {
      role: 'user',
      content: `Product info:\n${productText}\n\nBuyer question: ${queryText}\nQuery type: ${queryType}`,
    },
  ]

  const [originalRaw, fixedRaw] = await Promise.all([
    callSim(makeMessages(originalProductText)),
    callSim(makeMessages(proposedFixText)),
  ])

  const originalParsed = parseJson(originalRaw)
  const fixedParsed = parseJson(fixedRaw)

  const originalConfidence = Math.min(1.0, Math.max(0.0, originalParsed.confidence))
  const fixedConfidence = Math.min(1.0, Math.max(0.0, fixedParsed.confidence))
  const scoreDelta = Math.round((fixedConfidence - originalConfidence) * 100)

  const improvementReasons = buildImprovementReasons(
    originalParsed.hedges,
    fixedParsed.hedges,
    originalParsed.gaps,
    fixedParsed.gaps,
    originalConfidence,
    fixedConfidence,
  )

  return {
    queryText,
    originalAnswer: stripJson(originalRaw),
    fixedAnswer: stripJson(fixedRaw),
    originalConfidence,
    fixedConfidence,
    scoreDelta,
    improved: fixedConfidence > originalConfidence,
    improvementReasons,
    weakFixWarning,
  }
}
