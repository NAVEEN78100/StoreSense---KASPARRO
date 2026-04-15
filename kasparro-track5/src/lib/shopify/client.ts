import { ShopifyProduct, ShopifyPolicy, ShopifyVariant } from './types'
import { PRODUCTS_QUERY, POLICIES_QUERY } from './queries'

const DEFAULT_STOREFRONT_API_VERSION =
  process.env.SHOPIFY_STOREFRONT_API_VERSION ?? '2026-04'

export class ShopifyClientError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public code?: string,
  ) {
    super(message)
    this.name = 'ShopifyClientError'
  }
}

interface ShopifyGraphQLError {
  message?: string
  extensions?: {
    code?: string
  }
}

interface ShopifyResponseEnvelope<T> {
  data?: T
  errors?: ShopifyGraphQLError[]
}

interface ProductsResponse {
  products: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null }
    edges: Array<{
      node: {
        id: string
        title: string
        description: string
        handle: string
        vendor: string
        productType: string
        tags: string[]
        variants: {
          edges: Array<{
            node: {
              id: string
              title: string
              price: { amount: string }
              availableForSale: boolean
              sku: string | null
              weight: number | null
              weightUnit: string | null
            }
          }>
        }
        images: {
          edges: Array<{ node: { url: string; altText: string | null } }>
        }
        metafields: Array<{ namespace: string; key: string; value: string } | null>
      }
    }>
  }
}

interface PoliciesResponse {
  shop: {
    refundPolicy: { body: string } | null
    privacyPolicy: { body: string } | null
    shippingPolicy: { body: string } | null
    termsOfService: { body: string } | null
  }
}

interface ShopNameResponse {
  shop: { name: string }
}

export class ShopifyClient {
  private endpoint: string
  private token: string
  private buyerIp?: string

  constructor(storeUrl: string, storefrontToken: string, buyerIp?: string) {
    let normalized = storeUrl
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '')
    if (!normalized.includes('.')) {
      normalized = `${normalized}.myshopify.com`
    }
    this.endpoint = `https://${normalized}/api/${DEFAULT_STOREFRONT_API_VERSION}/graphql.json`
    this.token = storefrontToken
    this.buyerIp = buyerIp
  }

  async query<T>(gql: string, variables?: Record<string, unknown>): Promise<T> {
    const attempts = this.buildAuthAttempts()
    let publicAttemptError: ShopifyClientError | undefined
    let lastError: ShopifyClientError | undefined

    for (let index = 0; index < attempts.length; index++) {
      try {
        return await this.performQuery<T>(gql, variables, attempts[index])
      } catch (error) {
        if (!(error instanceof ShopifyClientError)) {
          throw error
        }

        lastError = error

        const isFinalAttempt = index === attempts.length - 1
        const canRetryWithAlternateAuth =
          !isFinalAttempt && this.isAuthFailure(error)

        if (index === 0 && canRetryWithAlternateAuth) {
          publicAttemptError = error
          continue
        }

        if (publicAttemptError) {
          throw new ShopifyClientError(
            `Storefront token was rejected for both public and private authentication. Public: ${publicAttemptError.message}. Private: ${error.message}.`,
            error.statusCode,
            error.code,
          )
        }

        throw error
      }
    }

    throw lastError ?? new ShopifyClientError('Shopify request failed')
  }

  private buildAuthAttempts(): Array<Record<string, string>> {
    const publicHeaders = {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': this.token,
    }

    const privateHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      'Shopify-Storefront-Private-Token': this.token,
    }

    if (this.buyerIp) {
      privateHeaders['Shopify-Storefront-Buyer-IP'] = this.buyerIp
    }

    return [publicHeaders, privateHeaders]
  }

  private isAuthFailure(error: ShopifyClientError): boolean {
    return error.statusCode === 401 || error.statusCode === 403 || error.code === 'UNAUTHORIZED' || error.code === 'ACCESS_DENIED'
  }

  private async performQuery<T>(
    gql: string,
    variables: Record<string, unknown> | undefined,
    headers: Record<string, string>,
  ): Promise<T> {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: gql, variables }),
    })

    const payload = await this.readResponsePayload<T>(response)
    const responseError = this.getResponseError(response, payload)

    if (responseError) {
      throw responseError
    }

    if (!payload || typeof payload.data === 'undefined') {
      throw new ShopifyClientError(
        'Shopify API returned a malformed response.',
        response.status,
      )
    }

    return payload.data
  }

  private async readResponsePayload<T>(response: Response): Promise<ShopifyResponseEnvelope<T> | undefined> {
    const text = await response.text()

    if (!text) {
      return undefined
    }

    try {
      return JSON.parse(text) as ShopifyResponseEnvelope<T>
    } catch {
      throw new ShopifyClientError(
        'Shopify API returned invalid JSON.',
        response.status,
      )
    }
  }

  private getResponseError<T>(
    response: Response,
    payload: ShopifyResponseEnvelope<T> | undefined,
  ): ShopifyClientError | undefined {
    const firstError = payload?.errors?.[0]
    const message = firstError?.message?.trim()
    const code = firstError?.extensions?.code?.trim()

    if (!response.ok) {
      return new ShopifyClientError(
        message || code || `Shopify API returned ${response.status}: ${response.statusText}`,
        response.status,
        code,
      )
    }

    if (firstError) {
      return new ShopifyClientError(
        message || code || 'Shopify Storefront API request failed.',
        response.status,
        code,
      )
    }

    return undefined
  }

  async validate(): Promise<{ valid: boolean; storeName: string | null; error?: string }> {
    try {
      const data = await this.query<ShopNameResponse>(`{ shop { name } }`)
      return { valid: true, storeName: data.shop.name }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      return { valid: false, storeName: null, error: message }
    }
  }

  async fetchProducts(): Promise<ShopifyProduct[]> {
    const products: ShopifyProduct[] = []
    let cursor: string | null = null
    let hasNextPage = true

    while (hasNextPage && products.length < 500) {
      const data: ProductsResponse = await this.query<ProductsResponse>(
        PRODUCTS_QUERY,
        cursor ? { cursor } : {},
      )

      for (const { node } of data.products.edges) {
        type VariantEdge = (typeof data.products.edges)[0]['node']['variants']['edges'][0]
        type ImageEdge = (typeof data.products.edges)[0]['node']['images']['edges'][0]
        type Metafield = { namespace: string; key: string; value: string }

        const variants: ShopifyVariant[] = node.variants.edges.map((e: VariantEdge) => ({
          id: e.node.id,
          title: e.node.title,
          price: e.node.price.amount,
          availableForSale: e.node.availableForSale,
          sku: e.node.sku,
          weight: e.node.weight,
          weightUnit: e.node.weightUnit,
        }))

        const images = node.images.edges.map((e: ImageEdge) => ({
          url: e.node.url,
          altText: e.node.altText,
        }))

        const metafields = (node.metafields ?? [])
          .filter((m): m is Metafield => m !== null)

        products.push({
          id: node.id,
          title: node.title,
          description: node.description,
          handle: node.handle,
          vendor: node.vendor,
          productType: node.productType,
          tags: node.tags,
          variants,
          images,
          metafields,
        })
      }

      hasNextPage = data.products.pageInfo.hasNextPage
      cursor = data.products.pageInfo.endCursor
    }

    return products
  }

  async fetchPolicies(): Promise<ShopifyPolicy[]> {
    const data = await this.query<PoliciesResponse>(POLICIES_QUERY)
    const { shop } = data
    const policies: ShopifyPolicy[] = []

    const policyTypes = [
      'refundPolicy',
      'privacyPolicy',
      'shippingPolicy',
      'termsOfService',
    ] as const

    for (const type of policyTypes) {
      const policy = shop[type]
      if (policy?.body) {
        policies.push({ type, body: policy.body })
      }
    }

    return policies
  }
}
