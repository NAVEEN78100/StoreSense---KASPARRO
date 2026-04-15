/**
 * Benchmark scenarios — 3 curated store archetypes with expected diagnostic outcomes.
 * Used by the /api/benchmarks endpoint so judges can validate the tool deterministically.
 */

export interface BenchmarkScenario {
  id: string
  name: string
  description: string
  archetype: string
  /** Representative product catalog (trimmed for demo) */
  sampleProducts: Array<{
    title: string
    vendor: string
    productType: string
    price: string
    description: string
    tags: string[]
  }>
  /** Expected diagnostic outcome ranges */
  expectedOutcome: {
    eligibilityScoreRange: [number, number]
    expectedTopGap: string
    expectedHighImpactCategories: string[]
    estimatedRecovery: number
  }
  /** Representative buyer queries this store struggles with */
  challengingQueries: string[]
  /** What fixes would dramatically improve score */
  prescribedFixes: string[]
}

export const BENCHMARK_SCENARIOS: BenchmarkScenario[] = [
  {
    id: 'budget-apparel',
    name: 'Budget Apparel Store',
    description:
      'A small fashion brand with minimal product descriptions, no policies, and no differentiation copy. ' +
      'AI agents cannot confidently recommend products because catalog data is sparse.',
    archetype: 'Sparse Catalog / Policy Gap',
    sampleProducts: [
      {
        title: 'Classic White Tee',
        vendor: 'UrbanBasics',
        productType: 'T-Shirt',
        price: '19.99',
        description: 'A great t-shirt. Comfortable and stylish.',
        tags: ['t-shirt', 'casual', 'white'],
      },
      {
        title: 'Slim Fit Jeans',
        vendor: 'UrbanBasics',
        productType: 'Jeans',
        price: '49.99',
        description: 'Blue jeans. Slim fit.',
        tags: ['jeans', 'denim', 'blue'],
      },
    ],
    expectedOutcome: {
      eligibilityScoreRange: [20, 40],
      expectedTopGap: 'catalog_ambiguity',
      expectedHighImpactCategories: ['catalog_ambiguity', 'policy_gap', 'weak_differentiation'],
      estimatedRecovery: 22,
    },
    challengingQueries: [
      'Best jeans under $60 for casual weekend wear',
      'T-shirts suitable for sensitive skin',
      'What is UrbanBasics return policy?',
      'Compare UrbanBasics vs other affordable fashion brands',
    ],
    prescribedFixes: [
      'Add material composition (e.g., "100% organic cotton, pre-shrunk") to all descriptions',
      'Add care instructions and fit guide to each product',
      'Publish a returns page with explicit 30-day policy and shipping times',
      'Add 3-bullet "Why choose us" section comparing to Amazon basics',
    ],
  },
  {
    id: 'tech-gadgets',
    name: 'Consumer Electronics / Tech Gadgets',
    description:
      'A tech accessories store with many variants and specs, but missing compatibility statements ' +
      'and comparison signals. AI agents get confused by variant complexity.',
    archetype: 'Complex Variants / Missing Constraints',
    sampleProducts: [
      {
        title: 'ProCharge 65W USB-C Hub',
        vendor: 'NexaGear',
        productType: 'Electronics',
        price: '89.99',
        description: 'USB-C hub with multiple ports. Fast charging. Silver color.',
        tags: ['usb-c', 'hub', 'charging', 'laptop'],
      },
      {
        title: 'WirelessPro Earbuds',
        vendor: 'NexaGear',
        productType: 'Headphones',
        price: '129.99',
        description: 'True wireless earbuds with noise cancellation. Black.',
        tags: ['earbuds', 'wireless', 'bluetooth', 'noise-cancelling'],
      },
    ],
    expectedOutcome: {
      eligibilityScoreRange: [35, 55],
      expectedTopGap: 'missing_constraint',
      expectedHighImpactCategories: ['missing_constraint', 'comparison_weakness', 'catalog_ambiguity'],
      estimatedRecovery: 19,
    },
    challengingQueries: [
      'USB-C hub compatible with MacBook Pro M3',
      'Best noise-cancelling earbuds under $150 for commuting',
      'NexaGear vs Anker which is better for a student?',
      'Earbuds suitable for running in rain',
    ],
    prescribedFixes: [
      'Add explicit device compatibility lists: "Compatible with MacBook Pro M1/M2/M3, Dell XPS, HP Spectre"',
      'Add IPX/waterproof ratings to earbuds',
      'Add spec table: battery life hours, charging time, codec support (AAC/aptX)',
      'Add comparison sidebar: "vs Anker" and "vs Sony WF-1000XM5"',
    ],
  },
  {
    id: 'wellness-beauty',
    name: 'Wellness & Natural Beauty',
    description:
      'A skincare/wellness brand with ingredient-rich products but vague suitability language. ' +
      'AI agents cannot confidently match products to skin types or health constraints.',
    archetype: 'Constraint-Heavy / Regulatory Gap',
    sampleProducts: [
      {
        title: 'HydraGlow Face Serum',
        vendor: 'PureRoot',
        productType: 'Skincare',
        price: '54.00',
        description: 'Natural face serum. Hydrating formula. Suitable for all skin types.',
        tags: ['serum', 'hydrating', 'natural', 'vegan'],
      },
      {
        title: 'Calm & Balance Supplement',
        vendor: 'PureRoot',
        productType: 'Supplement',
        price: '38.00',
        description: 'Daily wellness supplement. Natural ingredients.',
        tags: ['supplement', 'wellness', 'calm', 'natural'],
      },
    ],
    expectedOutcome: {
      eligibilityScoreRange: [25, 50],
      expectedTopGap: 'missing_constraint',
      expectedHighImpactCategories: ['missing_constraint', 'catalog_ambiguity', 'weak_differentiation'],
      estimatedRecovery: 21,
    },
    challengingQueries: [
      'Face serum for sensitive skin with rosacea',
      'Supplements safe during pregnancy',
      'Best natural serum for oily acne-prone skin',
      'PureRoot vs The Ordinary which has better ingredients?',
    ],
    prescribedFixes: [
      'List full ingredient deck (INCI names) for every product',
      'Add explicit suitability: "For: dry/oily/combination skin" and "NOT for: broken skin, pregnant women without doctor approval"',
      'Add dermatologist-tested or clinically proven claims if available',
      'Add head-to-head ingredient comparison vs The Ordinary or Cetaphil',
    ],
  },
]
