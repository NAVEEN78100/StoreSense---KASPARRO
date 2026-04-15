import type { PerceptionEngineResult, PerceptionResult } from '../ai/types'
import type { StoreContext } from '../shopify/types'
import type {
  DiagnosticReport,
  GapCategory,
  ActionItem,
  SKUVisibilityRow,
  ScoreBreakdown,
  ExecutiveSummary,
  ScoreCategoryImpact,
} from './types'

// ─── Public entry point ───────────────────────────────────────────────────────

export function runScoringEngine(
  sessionId: string,
  context: StoreContext,
  perception: PerceptionEngineResult,
): DiagnosticReport {
  const score = computeEligibilityScore(perception)
  const volatility = computeVolatility(perception.results)
  const gapCategories = computeGapCategories(perception.results)
  const actionItems = computeActionItems(gapCategories, perception.results, context)
  const skuVisibility = computeSKUVisibility(context, perception.results)
  const { low, high } = computeRevenueExposure(context, score)
  const scoreBreakdown = computeScoreBreakdown(perception, gapCategories)
  const executiveSummary = buildExecutiveSummary(score, gapCategories, actionItems, low, high)

  return {
    sessionId,
    storeUrl: context.storeUrl,
    eligibilityScore: score,
    inclusionVolatility: volatility,
    avgConfidence: parseFloat(perception.avgConfidence.toFixed(3)),
    totalQueries: perception.totalQueries,
    gapsFound: perception.gapsFound,
    gapCategories,
    actionItems,
    skuVisibility,
    revenueExposureLow: low,
    revenueExposureHigh: high,
    summary: buildSummary(score, gapCategories, actionItems),
    scoreBreakdown,
    executiveSummary,
    generatedAt: new Date().toISOString(),
  }
}

// ─── Score ────────────────────────────────────────────────────────────────────

function computeEligibilityScore(perception: PerceptionEngineResult): number {
  const n = perception.totalQueries
  if (n === 0) return 0

  const coverageScore = ((n - perception.gapsFound) / n) * 60
  const confidenceScore = perception.avgConfidence * 40
  let score = coverageScore + confidenceScore
  if (perception.gapsFound === 0) score += 5

  return Math.round(Math.min(100, Math.max(0, score)))
}

// ─── Score breakdown ──────────────────────────────────────────────────────────

function computeScoreBreakdown(
  perception: PerceptionEngineResult,
  gapCategories: GapCategory[],
): ScoreBreakdown {
  const n = perception.totalQueries
  const gapRate = n > 0 ? perception.gapsFound / n : 0
  const coverageScore = Math.round((1 - gapRate) * 60)
  const confidenceScore = Math.round(perception.avgConfidence * 40)
  const gapFreeBonus = perception.gapsFound === 0 ? 5 : 0
  const totalScore = coverageScore + confidenceScore + gapFreeBonus

  const categoryImpacts: ScoreCategoryImpact[] = gapCategories.map(cat => {
    const def = CATEGORY_DEFINITIONS[cat.name]
    const scorePenalty = def ? Math.round((def.scoreDelta * cat.count) / Math.max(1, gapCategories.reduce((s, c) => s + c.count, 0)) * 15) : 0
    return {
      category: cat.name,
      label: cat.name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      count: cat.count,
      scorePenalty,
    }
  }).sort((a, b) => b.scorePenalty - a.scorePenalty)

  const formulaExplainer =
    `Score = Coverage (${coverageScore}/60) + Confidence (${confidenceScore}/40)` +
    (gapFreeBonus > 0 ? ' + Gap-Free Bonus (5)' : '') +
    ` = ${totalScore}. Coverage measures how many buyer queries your catalog can fully answer. ` +
    `Confidence measures how certain an AI shopping agent is when answering. ` +
    `Both must improve for meaningful score gains.`

  return {
    coverageScore,
    confidenceScore,
    gapFreeBonus,
    totalScore: Math.min(100, totalScore),
    gapRate: parseFloat(gapRate.toFixed(3)),
    avgConfidencePct: Math.round(perception.avgConfidence * 100),
    categoryImpacts,
    formulaExplainer,
  }
}

// ─── Volatility ───────────────────────────────────────────────────────────────

function computeVolatility(results: PerceptionResult[]): number {
  if (results.length === 0) return 0
  const values = results.map(r => r.confidence)
  const mean = values.reduce((s, v) => s + v, 0) / values.length
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length
  return parseFloat(Math.sqrt(variance).toFixed(3))
}

// ─── Gap categories ───────────────────────────────────────────────────────────

const CATEGORY_DEFINITIONS: Record<
  string,
  { problem: string; suggestedFix: string; scoreDelta: number; merchantCopyTemplate: string }
> = {
  catalog_ambiguity: {
    problem: 'Product descriptions lack specificity for AI parsing',
    suggestedFix:
      'Add structured attribute sentences to each description: material, use-case, key differentiator, constraint compatibility',
    scoreDelta: 8,
    merchantCopyTemplate:
      '[Product Name] is made from [material/ingredient], designed specifically for [primary use case]. ' +
      'It excels at [key benefit] and is built for [target user or scenario]. ' +
      'Unlike generic alternatives, it [unique differentiator that addresses buyer hesitation]. ' +
      'Pairs well with [complementary product or use context].',
  },
  missing_constraint: {
    problem: 'Products missing constraint-eligibility signals',
    suggestedFix:
      "Add explicit compatibility statements: 'Suitable for X', 'Not recommended for Y', 'Works with Z'",
    scoreDelta: 7,
    merchantCopyTemplate:
      '✓ Suitable for: [use case 1], [use case 2], [use case 3]\n' +
      '✗ Not recommended for: [exclusion scenario]\n' +
      '• Works best when: [optimal condition]\n' +
      '• Compatible with: [systems, materials, or audiences it works with]\n' +
      '• Weight / dimensions / capacity: [measurable specs]',
  },
  comparison_weakness: {
    problem: 'No differentiation data for comparative AI queries',
    suggestedFix:
      "Add a 'Why choose us' section per product: 3 bullet points vs generic alternatives",
    scoreDelta: 6,
    merchantCopyTemplate:
      'Why Choose [Brand] Over Others?\n' +
      '• [Specific advantage 1 — measurable or verifiable fact]\n' +
      '• [Specific advantage 2 — e.g., warranty, material, certifications]\n' +
      '• [Specific advantage 3 — outcome or proof point from real customers]\n' +
      'Compared to typical options in this category, [Brand] [key differentiator].',
  },
  policy_gap: {
    problem: 'Shipping/return policies missing or too vague for AI parsing',
    suggestedFix:
      "Add structured policy page with numeric specifics: '30-day returns', 'Ships in 2–3 business days'",
    scoreDelta: 5,
    merchantCopyTemplate:
      'Our Promise:\n' +
      '• Free returns within 30 days of delivery — no questions asked\n' +
      '• Ships in 2–3 business days via tracked courier\n' +
      '• Estimated delivery: [X–Y days] to [regions]\n' +
      '• Customer support replies within 24 hours\n' +
      '• [100% satisfaction guarantee / warranty period]',
  },
  weak_differentiation: {
    problem: 'Products lack unique value proposition signals',
    suggestedFix:
      'Add benefit-focused sentences to descriptions: outcomes, proof points, or unique ingredients/materials',
    scoreDelta: 4,
    merchantCopyTemplate:
      'Built for [specific outcome or user type], [Product Name] delivers [measurable benefit] ' +
      'that most [category] products cannot match. [Specific proof: clinical data, certifications, or ' +
      'customer result]. The [key feature] ensures [benefit], making it ideal for [scenario where ' +
      'generic products fall short].',
  },
}

function computeGapCategories(results: PerceptionResult[]): GapCategory[] {
  const map = new Map<string, { queries: string[]; impacts: string[] }>()

  for (const r of results) {
    if (!r.gapFound || !r.category) continue
    const entry = map.get(r.category) ?? { queries: [], impacts: [] }
    entry.queries.push(r.queryText)
    if (r.impact) entry.impacts.push(r.impact)
    map.set(r.category, entry)
  }

  const categories: GapCategory[] = []
  for (const [name, { queries, impacts }] of map.entries()) {
    const severity: GapCategory['severity'] = impacts.includes('high')
      ? 'critical'
      : impacts.includes('medium')
        ? 'moderate'
        : 'minor'
    categories.push({ name, count: queries.length, severity, queries })
  }

  return categories.sort((a, b) => b.count - a.count)
}

// ─── Action items ─────────────────────────────────────────────────────────────

function computeActionItems(
  gapCategories: GapCategory[],
  results: PerceptionResult[],
  context: StoreContext,
): ActionItem[] {
  const topVendor = context.vendors[0] ?? 'your brand'
  const topType = context.productTypes[0] ?? 'product'

  const items: ActionItem[] = gapCategories.map((cat, idx) => {
    const def = CATEGORY_DEFINITIONS[cat.name] ?? {
      problem: `Issues detected in category: ${cat.name}`,
      suggestedFix: 'Review and improve catalog data for this category',
      scoreDelta: 3,
      merchantCopyTemplate: '[Add specific product copy here addressing the detected gap]',
    }

    const impact: ActionItem['impact'] =
      cat.severity === 'critical' ? 'high' : cat.severity === 'moderate' ? 'medium' : 'low'

    const affectedQueryIds = results
      .filter(r => r.gapFound && r.category === cat.name)
      .map(r => r.queryId)

    // Personalise copy template with real store data
    const merchantCopy = def.merchantCopyTemplate
      .replace(/\[Brand\]/gi, topVendor)
      .replace(/\[Product Name\]/gi, topType)

    return {
      priority: idx + 1,
      category: cat.name,
      problem: def.problem,
      suggestedFix: def.suggestedFix,
      merchantCopy,
      impact,
      scoreDeltaEstimate: def.scoreDelta,
      affectedQueryIds,
    }
  })

  return items
    .sort((a, b) => b.scoreDeltaEstimate - a.scoreDeltaEstimate)
    .map((item, idx) => ({ ...item, priority: idx + 1 }))
}

// ─── SKU visibility ───────────────────────────────────────────────────────────

function avgConfidences(values: number[], fallback = 0.5): number {
  if (values.length === 0) return fallback * 100
  return (values.reduce((s, v) => s + v, 0) / values.length) * 100
}

function computeSKUVisibility(
  context: StoreContext,
  results: PerceptionResult[],
): SKUVisibilityRow[] {
  const rows: SKUVisibilityRow[] = []

  for (const product of context.products) {
    const nameLower = product.title.toLowerCase()
    const vendorLower = product.vendor.toLowerCase()
    const typeLower = product.productType.toLowerCase()

    const matches = results.filter(r => {
      const q = r.queryText.toLowerCase()
      return q.includes(nameLower) || q.includes(vendorLower) || q.includes(typeLower)
    })

    const comparative = matches.filter(r => r.queryType === 'comparative').map(r => r.confidence)
    const bestInCat = matches.filter(r => r.queryType === 'best_in_category').map(r => r.confidence)
    const constraint = matches.filter(r => r.queryType === 'constraint_driven').map(r => r.confidence)

    const comparativeScore = parseFloat(avgConfidences(comparative).toFixed(1))
    const bestInCategoryScore = parseFloat(avgConfidences(bestInCat).toFixed(1))
    const constraintScore = parseFloat(avgConfidences(constraint).toFixed(1))
    const overallVisibility = parseFloat(
      (comparativeScore * 0.35 + bestInCategoryScore * 0.35 + constraintScore * 0.3).toFixed(1),
    )

    const worstMatch = matches
      .filter(r => r.gapFound && r.gapDescription)
      .sort((a, b) => a.confidence - b.confidence)[0]

    rows.push({
      productTitle: product.title,
      productId: product.id,
      comparativeScore,
      bestInCategoryScore,
      constraintScore,
      overallVisibility,
      topGap: worstMatch?.gapDescription ?? null,
    })
  }

  return rows.sort((a, b) => a.overallVisibility - b.overallVisibility).slice(0, 20)
}

// ─── Revenue exposure ─────────────────────────────────────────────────────────

function computeRevenueExposure(
  context: StoreContext,
  score: number,
): { low: number; high: number } {
  const estimatedAOV = context.priceRange.max * 0.4
  const estimatedMonthlyOrders = context.totalProducts * 3
  const estimatedMonthlyRevenue = estimatedAOV * estimatedMonthlyOrders
  const riskFactor = (100 - score) / 100

  return {
    low: Math.round(estimatedMonthlyRevenue * riskFactor * 0.05),
    high: Math.round(estimatedMonthlyRevenue * riskFactor * 0.2),
  }
}

// ─── Executive summary ────────────────────────────────────────────────────────

function buildExecutiveSummary(
  score: number,
  gapCategories: GapCategory[],
  actionItems: ActionItem[],
  revenueLow: number,
  revenueHigh: number,
): ExecutiveSummary {
  const grade: ExecutiveSummary['grade'] =
    score >= 85 ? 'Excellent' : score >= 65 ? 'Good' : score >= 40 ? 'Needs Work' : 'Critical'

  const gradeMessages: Record<ExecutiveSummary['grade'], string> = {
    Excellent: 'Your store is exceptionally well-represented by AI shopping agents.',
    Good: 'Your store has solid AI representation with a few fixable gaps.',
    'Needs Work': 'AI shopping agents struggle to confidently recommend your products.',
    Critical: 'Your store is nearly invisible to AI-powered shopping assistants.',
  }

  const headline = gradeMessages[grade]

  const topCat = gapCategories[0]
  const topIssue = topCat
    ? `Your biggest issue is ${topCat.name.replace(/_/g, ' ')} (${topCat.count} affected query type${topCat.count !== 1 ? 's' : ''}). ${CATEGORY_DEFINITIONS[topCat.name]?.problem ?? ''}`
    : 'No significant representation gaps were detected.'

  const quickWins: string[] = actionItems.slice(0, 3).map(a => {
    return `#${a.priority} ${a.category.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}: ${a.suggestedFix.slice(0, 90)}${a.suggestedFix.length > 90 ? '...' : ''} (est. +${a.scoreDeltaEstimate} pts)`
  })

  const estimatedRecovery = actionItems
    .filter(a => a.impact !== 'low')
    .reduce((sum, a) => sum + a.scoreDeltaEstimate, 0)

  const revenueRiskStatement =
    revenueLow > 0
      ? `Estimated $${revenueLow.toLocaleString()}–$${revenueHigh.toLocaleString()}/mo in revenue may be lost to AI recommendation gaps. Fixing top issues could recover most of this.`
      : 'Revenue exposure is minimal based on current catalog size and price range.'

  return { grade, headline, topIssue, quickWins, estimatedRecovery, revenueRiskStatement }
}

// ─── Text summary ─────────────────────────────────────────────────────────────

function buildSummary(
  score: number,
  gapCategories: GapCategory[],
  actionItems: ActionItem[],
): string {
  if (gapCategories.length === 0) {
    return `Your store scored ${score}/100 on structural eligibility. No significant gaps were detected — your catalog is well-optimised for AI shopping assistants.`
  }
  const topAction = actionItems[0]
  const topCat = gapCategories.find(c => c.name === topAction?.category) ?? gapCategories[0]
  const catLabel = topCat.name.replace(/_/g, ' ')
  const delta = topAction?.scoreDeltaEstimate ?? 0
  return `Your store scored ${score}/100 on structural eligibility. The top gap is ${catLabel} affecting ${topCat.count} query type${topCat.count === 1 ? '' : 's'} — fixing this alone could recover ~${delta} point${delta === 1 ? '' : 's'}.`
}
