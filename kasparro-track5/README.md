# Kasparro — AI Representation Optimizer for Shopify

> **Hackathon submission** · Track 5 · *Shopify × AI Agents*

Kasparro diagnoses how AI shopping agents perceive a Shopify store, surfaces actionable gaps in catalog representation, and quantifies the revenue at risk — all in under 30 seconds.

---

## What It Does

AI shopping assistants (ChatGPT Shopping, Perplexity, Google AI Overviews) increasingly decide which products get recommended to buyers. Stores with weak, ambiguous, or incomplete catalog data get silently excluded.

Kasparro simulates how these agents experience your Shopify store:

1. **Fetches** your live catalog via the Storefront API (products, variants, images, metafields, policies)
2. **Builds** 18 structured buyer queries — comparative, best-in-category, and constraint-driven
3. **Runs** each query through a multi-provider LLM chain (Gemini → Groq → Cerebras fallback)
4. **Scores** your store's structural eligibility with a transparent, weighted formula
5. **Diagnoses** gaps with evidence snippets from the actual LLM response
6. **Generates** prioritised action plan with ready-to-paste merchant copy
7. **Simulates** before/after impact of proposed fixes with structured reasoning

---

## Architecture

```
Browser (Next.js 16)
│
├── / (landing) → POST /api/analyze
│     │
│     ├── ShopifyClient.fetchProducts()     ← Storefront GraphQL (images + metafields)
│     ├── ShopifyClient.fetchPolicies()     ← refund / shipping / privacy
│     ├── buildStoreContext()               ← catalogue hash, price range, tags
│     │
│     ├── runPerceptionEngine()             ← 18 queries, concurrency=3
│     │     ├── callAcrossProviders()       ← Gemini → Groq → Cerebras
│     │     └── parseConfidenceJSON()       ← confidence + hedges + gaps + evidence
│     │
│     ├── runScoringEngine()
│     │     ├── computeEligibilityScore()   ← Coverage (60%) + Confidence (40%) + Bonus (5)
│     │     ├── computeScoreBreakdown()     ← Transparent formula + category impacts
│     │     ├── buildExecutiveSummary()     ← Grade + quick wins + revenue risk
│     │     ├── computeActionItems()        ← Ranked fixes + merchantCopy templates
│     │     └── computeSKUVisibility()      ← Per-product scores across 3 query types
│     │
│     └── Neon PostgreSQL (Drizzle ORM)     ← Persist session + gap results
│
├── /dashboard → tabs
│     ├── Executive Summary               (grade, quick wins, revenue risk)
│     ├── Gap Analysis                    (evidence snippets, hedges, impact)
│     ├── Action Plan                     (ranked fixes + copy-to-clipboard templates)
│     ├── Score Breakdown                 (visual formula bars + category impacts)
│     ├── SKU Visibility                  (per-product exposure across query types)
│     └── Simulator                       (before/after with improvement reasons)
│
├── POST /api/simulate                    ← Before/after delta + weak-fix guard
└── GET  /api/benchmarks                  ← 3 reference scenarios for validation
```

---

## Scoring Methodology

```
Eligibility Score = (Coverage × 60) + (Confidence × 40) + Gap-Free Bonus
```

| Component | Weight | Definition |
|---|---|---|
| **Coverage** | 60 pts | % of 18 queries answerable without a gap |
| **Confidence** | 40 pts | Average LLM certainty score (0–1) across all queries |
| **Gap-Free Bonus** | +5 pts | Bonus if zero gaps detected |
| **Max possible** | 105 → capped at 100 | |

### Gap Categories

| Category | Problem | Score Impact |
|---|---|---|
| `catalog_ambiguity` | Descriptions too vague for AI parsing | −8 pts/query |
| `missing_constraint` | No suitability/compatibility signals | −7 pts |
| `comparison_weakness` | No differentiation vs competitors | −6 pts |
| `policy_gap` | Shipping/returns missing or vague | −5 pts |
| `weak_differentiation` | No unique value proposition | −4 pts |

---

## Benchmark Scenarios

Three reference store archetypes are available at `GET /api/benchmarks`:

| ID | Name | Expected Score | Top Gap |
|---|---|---|---|
| `budget-apparel` | Budget Apparel Store | 20–40 | `catalog_ambiguity` |
| `tech-gadgets` | Consumer Electronics | 35–55 | `missing_constraint` |
| `wellness-beauty` | Wellness & Beauty | 25–50 | `missing_constraint` |

Each scenario includes sample products, challenging queries, expected outcomes, and prescribed fixes for measurable delta validation.

---

## LLM Provider Chain

| Provider | Models | Role |
|---|---|---|
| **Google Gemini** | `gemini-2.5-flash`, `gemini-2.0-flash`, `gemini-1.5-flash` | Primary |
| **Groq (Llama)** | `llama-3.3-70b-versatile`, `llama-3.1-8b-instant` | Fallback 1 |
| **Cerebras** | `llama-3.3-70b` | Fallback 2 |

- Rate-limit aware: backs off on 429, fails over on model deprecation
- Concurrency-limited to 3 simultaneous calls (free-tier friendly)
- Each result records which provider was used

---

## Evidence Extraction

Every gap result includes an `evidenceSnippet` — a verbatim quote from the product catalog (or the sentinel `NO_DATA`) that the AI used when answering. This proves **what exactly is missing**, not just that something is.

---

## Simulator

1. Select a detected gap
2. Paste improved product copy
3. Two parallel LLM calls run (original vs fixed catalog context)
4. Returns: confidence delta, improvement reasons, and a **weak-fix warning** if copy is too generic

---

## Quick Start

```bash
cd kasparro-track5
pnpm install
pnpm dev
# Open http://localhost:3000
```

**Required environment variables** (see `.env.local`):

```env
DATABASE_URL=          # Neon PostgreSQL
GEMINI_API_KEY=        # Google AI Studio
GROQ_API_KEY=          # Groq (free tier)
CEREBRAS_API_KEY=      # Cerebras (free tier)
NEXTAUTH_SECRET=       # Random string
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Demo Script (end-to-end)

1. Open `http://localhost:3000`
2. Enter any Shopify store: `yourstore.myshopify.com` + Storefront API token
3. Click **Run Diagnostic** — wait ~20–30 seconds
4. Dashboard loads:
   - **Executive Summary** → Grade + revenue risk statement
   - **Gap Analysis** → Evidence snippets showing exactly what's missing
   - **Action Plan** → Priority 1 fix with one-click copy template
   - **Score Breakdown** → Visual formula bars
   - **Simulator** → Paste the copy template from Action Plan, click Simulate
5. Click **↓ Export JSON** for the structured report
6. Hit `GET /api/benchmarks` to validate against reference scenarios

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2, React 19 |
| Styling | TailwindCSS v4 |
| Database | Neon PostgreSQL + Drizzle ORM |
| Auth | NextAuth v5 (Google OAuth + credentials) |
| AI | OpenAI SDK (Gemini / Groq / Cerebras) |
| Email | Resend |
| UI | Radix UI, shadcn/ui, Recharts |

---

## Limitations

- Revenue figures are **estimates** based on product count × price — not real transaction data
- Score is based on a fixed set of 18 query templates; real AI agent query distributions vary
- LLM confidence scoring is probabilistic — outputs vary between runs (volatility metric captures this)
- Storefront API requires `unauthenticated_read_product_listings` scope; admin-only stores cannot be analyzed

---

## File Structure

```
src/
├── app/
│   ├── api/analyze/         ← Main diagnostic pipeline
│   ├── api/simulate/        ← Before/after simulator
│   ├── api/benchmarks/      ← Reference scenarios (GET)
│   └── dashboard/           ← Report UI
├── lib/
│   ├── ai/
│   │   ├── perception-engine.ts   ← 18-query LLM runner
│   │   ├── prompts.ts             ← System + user prompt builder (images, metafields, evidence)
│   │   ├── query-builder.ts       ← Dynamic query generation
│   │   ├── simulator.ts           ← Before/after delta engine
│   │   └── types.ts
│   ├── analysis/
│   │   ├── scoring-engine.ts      ← Score, breakdown, executive summary, merchant copy
│   │   └── types.ts
│   ├── benchmarks/
│   │   └── scenarios.ts           ← 3 reference store archetypes
│   └── shopify/
│       ├── client.ts              ← GraphQL client with auth fallback
│       ├── context-builder.ts
│       └── queries.ts
└── components/dashboard/
    ├── ScoreRing.tsx
    ├── ScoreBreakdown.tsx         ← NEW: formula bars + category impacts
    ├── ExecutiveSummary.tsx       ← NEW: grade + quick wins + revenue risk
    ├── GapCards.tsx               ← evidence snippets
    ├── ActionPlan.tsx             ← merchant copy templates + clipboard
    ├── SKUTable.tsx
    └── SimulatorPanel.tsx         ← improvement reasons + weak-fix guard
```
