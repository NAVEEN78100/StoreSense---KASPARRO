export interface ShopifyVariant {
  id: string
  title: string
  price: string
  availableForSale: boolean
  sku: string | null
  weight: number | null
  weightUnit: string | null
}

export interface ShopifyProduct {
  id: string
  title: string
  description: string
  handle: string
  vendor: string
  productType: string
  tags: string[]
  variants: ShopifyVariant[]
  images: { url: string; altText: string | null }[]
  metafields: { key: string; value: string; namespace: string }[]
}

export interface ShopifyPolicy {
  type: 'refundPolicy' | 'privacyPolicy' | 'shippingPolicy' | 'termsOfService'
  body: string | null
}

export interface StoreContext {
  storeUrl: string
  catalogHash: string
  products: ShopifyProduct[]
  policies: ShopifyPolicy[]
  totalProducts: number
  productTypes: string[]
  vendors: string[]
  tags: string[]
  priceRange: { min: number; max: number }
  fetchedAt: string
}
