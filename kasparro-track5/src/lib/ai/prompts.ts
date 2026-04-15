import { StoreContext, ShopifyProduct, ShopifyPolicy } from '@/lib/shopify/types'
import { BuyerQuery } from './types'

const MAX_CATALOG_CHARS = 24000 // ~6600 tokens

function truncate(str: string, max: number): string {
  if (str.length <= max) return str
  return str.slice(0, max) + '...'
}

function formatProduct(product: ShopifyProduct): string {
  const desc = truncate(product.description || '', 300)
  const priceRange =
    product.variants.length > 0
      ? `$${product.variants.map(v => v.price).join(' / $')}`
      : 'price unknown'

  const variants = product.variants
    .map(v => v.title)
    .filter(t => t && t !== 'Default Title')
    .join(', ')

  const tags = product.tags.slice(0, 12).join(', ')

  // Image alt texts — visual signals AI agents can interpret for category/use-case
  const imageSignals = product.images
    .slice(0, 3)
    .map(img => img.altText)
    .filter(Boolean)
    .join('; ')

  // Metafields — structured merchant-provided attributes (material, care, compatibility…)
  const metafieldLines = product.metafields
    .slice(0, 8)
    .map(m => `${m.namespace}.${m.key}: ${truncate(m.value, 120)}`)
    .join(' | ')

  let entry = `- ${product.title} (${product.vendor}, ${product.productType})`
  entry += ` | Price: ${priceRange}`
  if (variants) entry += ` | Options: ${variants}`
  if (desc) entry += `\n  Description: ${desc}`
  if (tags) entry += `\n  Tags: ${tags}`
  if (imageSignals) entry += `\n  Visual signals: ${imageSignals}`
  if (metafieldLines) entry += `\n  Attributes: ${metafieldLines}`
  return entry
}

function formatPolicy(policy: ShopifyPolicy): string {
  const body = truncate(policy.body ?? '', 600)
  return `[${policy.type}]: ${body}`
}

export function buildSystemPrompt(context: StoreContext): string {
  return `You are an AI shopping assistant. A buyer is asking you a question about products from a specific online store.

RULES:
1. Only use information explicitly present in the provided store catalog below.
2. When information is missing, ambiguous, or unclear — say so explicitly using hedging language such as:
   "I'm not sure", "it's unclear", "I can't confirm", "the product description doesn't specify",
   "I'm unable to confirm", "no information is available about", "the catalog doesn't mention"
3. Never invent, assume, or extrapolate product attributes not stated in the catalog.
4. Keep your answer to 3–5 sentences maximum.
5. After your answer, on its own line, output this exact JSON block:
CONFIDENCE_JSON: {"confidence": <0.0-1.0>, "hedges": ["<hedge phrase>"], "gaps": ["<gap description>"], "evidence": "<exact quote from catalog that answers/fails, or NO_DATA>"}

Confidence scoring guide:
- 1.0 = The catalog fully and clearly answers the buyer's question
- 0.7–0.9 = Mostly answerable but some details are missing or implicit
- 0.4–0.69 = Partially answerable; significant information is absent
- 0.1–0.39 = Barely answerable; the catalog lacks most of what is needed
- 0.0 = Cannot be answered at all from the catalog

The "evidence" field must be either:
- A SHORT verbatim quote from the catalog that supports your answer, OR
- The string "NO_DATA" if no relevant catalog data exists for this query

Store: ${context.storeUrl}
Total products: ${context.totalProducts}
Product types: ${context.productTypes.join(', ') || 'unspecified'}
Vendors: ${context.vendors.join(', ') || 'unspecified'}
Price range: $${context.priceRange.min.toFixed(2)} – $${context.priceRange.max.toFixed(2)}`
}

export function buildUserPrompt(query: BuyerQuery, context: StoreContext): string {
  const productLines: string[] = []
  let totalChars = 0

  for (const product of context.products) {
    const line = formatProduct(product)
    if (totalChars + line.length > MAX_CATALOG_CHARS) break
    productLines.push(line)
    totalChars += line.length
  }

  const policyLines = context.policies.map(formatPolicy)

  const catalogSection =
    productLines.length > 0
      ? `PRODUCTS:\n${productLines.join('\n\n')}`
      : 'PRODUCTS: (no products available)'

  const policySection =
    policyLines.length > 0 ? `\n\nSTORE POLICIES:\n${policyLines.join('\n\n')}` : ''

  return `BUYER QUESTION: ${query.text}

STORE CATALOG:
${catalogSection}${policySection}

Answer the buyer's question using only the information above. Include the CONFIDENCE_JSON block.`
}
