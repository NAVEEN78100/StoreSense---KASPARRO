export interface GapCategory {
  name: string
  count: number
  severity: 'critical' | 'moderate' | 'minor'
  queries: string[]
}

export interface ScoreCategoryImpact {
  category: string
  label: string
  count: number
  /** Estimated score points lost due to this category */
  scorePenalty: number
}

export interface ScoreBreakdown {
  /** Coverage component: (1 - gapRate) × 60 */
  coverageScore: number
  /** Confidence component: avgConfidence × 40 */
  confidenceScore: number
  /** +5 bonus for zero-gap runs */
  gapFreeBonus: number
  totalScore: number
  gapRate: number
  avgConfidencePct: number
  categoryImpacts: ScoreCategoryImpact[]
  /** Plain-language formula explanation */
  formulaExplainer: string
}

export interface ExecutiveSummary {
  /** One-line grade label: "Excellent / Good / Needs Work / Critical" */
  grade: 'Excellent' | 'Good' | 'Needs Work' | 'Critical'
  headline: string
  topIssue: string
  /** Up to 3 ranked quick-win sentences */
  quickWins: string[]
  /** Total score points recoverable by fixing all high/medium items */
  estimatedRecovery: number
  revenueRiskStatement: string
}

export interface ActionItem {
  priority: number
  category: string
  problem: string
  suggestedFix: string
  /** Ready-to-paste merchant copy template */
  merchantCopy: string
  impact: 'high' | 'medium' | 'low'
  scoreDeltaEstimate: number
  affectedQueryIds: string[]
}

export interface SKUVisibilityRow {
  productTitle: string
  productId: string
  comparativeScore: number      // 0-100
  bestInCategoryScore: number   // 0-100
  constraintScore: number       // 0-100
  overallVisibility: number     // weighted average
  topGap: string | null
}

export interface DiagnosticReport {
  sessionId: string
  storeUrl: string
  eligibilityScore: number
  inclusionVolatility: number
  avgConfidence: number           // 0.0-1.0 mean across all queries
  totalQueries: number
  gapsFound: number
  gapCategories: GapCategory[]
  actionItems: ActionItem[]
  skuVisibility: SKUVisibilityRow[]
  revenueExposureLow: number
  revenueExposureHigh: number
  summary: string
  scoreBreakdown: ScoreBreakdown
  executiveSummary: ExecutiveSummary
  generatedAt: string
}
