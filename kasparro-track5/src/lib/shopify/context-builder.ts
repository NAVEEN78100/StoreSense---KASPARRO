import { createHash } from 'crypto'
import { ShopifyProduct, ShopifyPolicy, StoreContext } from './types'

export function buildStoreContext(
  storeUrl: string,
  products: ShopifyProduct[],
  policies: ShopifyPolicy[],
): StoreContext {
  const productTypesSet = new Set<string>()
  const vendorsSet = new Set<string>()
  const tagsSet = new Set<string>()
  let priceMin = Infinity
  let priceMax = -Infinity

  for (const product of products) {
    if (product.productType) productTypesSet.add(product.productType)
    if (product.vendor) vendorsSet.add(product.vendor)
    for (const tag of product.tags) tagsSet.add(tag)

    for (const variant of product.variants) {
      const price = parseFloat(variant.price)
      if (!isNaN(price)) {
        if (price < priceMin) priceMin = price
        if (price > priceMax) priceMax = price
      }
    }
  }

  const productTypes = Array.from(productTypesSet).sort()
  const vendors = Array.from(vendorsSet).sort()
  const tags = Array.from(tagsSet).sort()

  if (priceMin === Infinity) priceMin = 0
  if (priceMax === -Infinity) priceMax = 0

  const catalogHash = createHash('sha256')
    .update(storeUrl + products.length + productTypes.join(','))
    .digest('hex')

  return {
    storeUrl,
    catalogHash,
    products,
    policies,
    totalProducts: products.length,
    productTypes,
    vendors,
    tags,
    priceRange: { min: priceMin, max: priceMax },
    fetchedAt: new Date().toISOString(),
  }
}
