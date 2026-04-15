import { StoreContext } from '@/lib/shopify/types'
import { BuyerQuery } from './types'

function pick<T>(arr: T[], fallback: T): T {
  return arr.length > 0 ? arr[Math.floor(Math.random() * arr.length)] : fallback
}


function roundedMax(price: number): number {
  if (price <= 0) return 100
  return Math.ceil(price / 50) * 50
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

export function buildQueries(context: StoreContext): BuyerQuery[] {
  const { vendors, productTypes, tags, priceRange } = context

  const vendorList = vendors.length > 0 ? vendors : ['this brand']
  const typeList = productTypes.length > 0 ? productTypes : ['product']
  const tagList = tags.length > 0 ? tags : ['everyday use', 'quality', 'durable']

  const maxPrice = roundedMax(priceRange.max)

  const queries: BuyerQuery[] = []
  let counter = 1

  const id = (): string => {
    const n = pad(counter++)
    return `q${n}`
  }

  // 6 Comparative queries
  const comparativeTemplates: string[] = [
    `Compare ${pick(vendorList, 'this brand')} ${pick(typeList, 'product')} vs alternatives for ${pick(tagList, 'everyday use')}`,
    `Is ${pick(vendorList, 'this brand')} better than other brands for ${pick(tagList, 'quality')}?`,
    `${pick(vendorList, 'this brand')} ${pick(typeList, 'product')} vs competitors — which is better?`,
    `How does ${pick(vendorList, 'this brand')} ${pick(typeList, 'product')} compare to similar products on the market?`,
    `${pick(vendorList, 'this brand')} vs other brands: which ${pick(typeList, 'product')} has better ${pick(tagList, 'value')}?`,
    `Should I buy ${pick(vendorList, 'this brand')} or a competitor's ${pick(typeList, 'product')} for ${pick(tagList, 'everyday use')}?`,
  ]

  for (const text of comparativeTemplates) {
    queries.push({ id: id(), text, type: 'comparative' })
  }

  // 6 Best-in-category queries
  const bestInCategoryTemplates: string[] = [
    `Best ${pick(typeList, 'product')} under $${maxPrice}`,
    `Top-rated ${pick(typeList, 'product')} for ${pick(tagList, 'everyday use')}`,
    `Recommended ${pick(typeList, 'product')} with ${pick(tagList, 'quality')} features`,
    `What is the best ${pick(typeList, 'product')} available right now?`,
    `Best value ${pick(typeList, 'product')} for ${pick(tagList, 'daily use')} under $${Math.ceil(maxPrice * 0.6)}`,
    `Highest quality ${pick(typeList, 'product')} for ${pick(tagList, 'professionals')}`,
  ]

  for (const text of bestInCategoryTemplates) {
    queries.push({ id: id(), text, type: 'best_in_category' })
  }

  // 6 Constraint-driven queries
  const constraintTemplates: string[] = [
    `${pick(typeList, 'product')} that works for ${pick(tagList, 'everyday use')}`,
    `${pick(typeList, 'product')} suitable for ${pick(tagList, 'beginners')}`,
    `Which ${pick(typeList, 'product')} works for ${pick(tagList, 'outdoor')} use?`,
    `${pick(typeList, 'product')} compatible with ${pick(tagList, 'sensitive skin')} needs`,
    `${pick(typeList, 'product')} under $${Math.ceil(maxPrice * 0.4)} that still offers ${pick(tagList, 'quality')}`,
    `Which ${pick(typeList, 'product')} is best for someone who needs ${pick(tagList, 'durability')}?`,
  ]

  for (const text of constraintTemplates) {
    queries.push({ id: id(), text, type: 'constraint_driven' })
  }

  return queries
}
