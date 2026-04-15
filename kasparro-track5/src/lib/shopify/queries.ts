export const PRODUCTS_QUERY = `
  query Products($cursor: String) {
    products(first: 100, after: $cursor) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          title
          description
          handle
          vendor
          productType
          tags
          variants(first: 10) {
            edges {
              node {
                id
                title
                price {
                  amount
                }
                availableForSale
                sku
                weight
                weightUnit
              }
            }
          }
          images(first: 3) {
            edges {
              node {
                url
                altText
              }
            }
          }
          metafields(
            identifiers: [
              { namespace: "custom", key: "" }
              { namespace: "product", key: "" }
              { namespace: "descriptors", key: "" }
            ]
          ) {
            namespace
            key
            value
          }
        }
      }
    }
  }
`

export const POLICIES_QUERY = `
  query Policies {
    shop {
      refundPolicy {
        body
      }
      privacyPolicy {
        body
      }
      shippingPolicy {
        body
      }
      termsOfService {
        body
      }
    }
  }
`
