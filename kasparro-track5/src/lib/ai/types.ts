export type QueryType = 'comparative' | 'best_in_category' | 'constraint_driven'

export interface BuyerQuery {
  id: string
  text: string
  type: QueryType
  focusCategory?: string
}

export interface PerceptionResult {
  queryId: string
  queryText: string
  queryType: QueryType
  claudeAnswer: string
  confidence: number
  gapFound: boolean
  gapDescription: string | null
  /** Exact phrase from the catalog (or 'NO_DATA') explaining why the gap exists */
  evidenceSnippet: string | null
  hedges: string[]
  category:
    | 'catalog_ambiguity'
    | 'missing_constraint'
    | 'weak_differentiation'
    | 'policy_gap'
    | 'comparison_weakness'
    | null
  impact: 'high' | 'medium' | 'low' | null
  /** Which LLM provider satisfied this query */
  provider?: string
}

export interface PerceptionEngineResult {
  results: PerceptionResult[]
  totalQueries: number
  gapsFound: number
  avgConfidence: number
  durationMs: number
  /** Providers that responded at least once */
  providersUsed?: string[]
}
