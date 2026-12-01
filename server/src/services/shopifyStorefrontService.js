import { env } from '../config/env.js';

const MOCK_SHOP_ENDPOINT = 'https://mock.shop/api';

const PRODUCT_CARD_FRAGMENT = `
  id
  handle
  title
  description
  vendor
  productType
  availableForSale
  onlineStoreUrl
  featuredImage {
    url
    altText
  }
  images(first: 4) {
    edges {
      node {
        url
        altText
      }
    }
  }
  priceRange {
    minVariantPrice {
      amount
      currencyCode
    }
  }
  compareAtPriceRange {
    maxVariantPrice {
      amount
      currencyCode
    }
  }
  variants(first: 10) {
    edges {
      node {
        id
        title
        availableForSale
        price {
          amount
          currencyCode
        }
        compareAtPrice {
          amount
          currencyCode
        }
        selectedOptions {
          name
          value
        }
        image {
          url
        }
      }
    }
  }
`;

export function getShopifyConfigStatus() {
  const configured = Boolean(env.shopifyStoreDomain && env.shopifyStorefrontToken);
  return {
    configured,
    mode: configured ? 'shopify_storefront' : env.shopifyUseMockShop ? 'mock_shop' : 'disabled',
    storeDomain: configured ? env.shopifyStoreDomain : env.shopifyUseMockShop ? 'mock.shop' : null,
    apiVersion: env.shopifyApiVersion,
  };
}

export async function shopifyGraphQL(query, variables = {}) {
  const status = getShopifyConfigStatus();
  if (status.mode === 'disabled') {
    throw new Error('Shopify Storefront integration is disabled. Configure SHOPIFY_STORE_DOMAIN and SHOPIFY_STOREFRONT_TOKEN.');
  }

  const endpoint = status.configured
    ? `https://${env.shopifyStoreDomain}/api/${env.shopifyApiVersion}/graphql.json`
    : MOCK_SHOP_ENDPOINT;

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (status.configured) {
    headers['X-Shopify-Storefront-Access-Token'] = env.shopifyStorefrontToken;
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(7000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Shopify Storefront API error (${res.status}): ${body.slice(0, 200)}`);
  }

  const json = await res.json();
  if (Array.isArray(json.errors) && json.errors.length > 0) {
    throw new Error(json.errors.map((e) => e.message).join('; '));
  }

  return { data: json.data, status };
}

export function normalizeShopifyProduct(node, status) {
  const variants = (node.variants?.edges || []).map((e) => e.node);
  const firstVariant = variants[0] || null;
  const priceAmount = Number(
    firstVariant?.price?.amount ?? node.priceRange?.minVariantPrice?.amount ?? 0
  );
  const mrpAmount = Number(
    firstVariant?.compareAtPrice?.amount ??
      node.compareAtPriceRange?.maxVariantPrice?.amount ??
      priceAmount
  );
  const currency =
    firstVariant?.price?.currencyCode ||
    node.priceRange?.minVariantPrice?.currencyCode ||
    'USD';

  const images = (node.images?.edges || [])
    .map((e) => e.node?.url)
    .filter(Boolean);
  if (images.length === 0 && node.featuredImage?.url) {
    images.push(node.featuredImage.url);
  }

  const storeHost = status?.storeDomain || 'mock.shop';
  const productUrl =
    node.onlineStoreUrl || `https://${storeHost}/products/${node.handle}`;

  return {
    id: `shopify-${node.handle}`,
    shopifyId: node.id,
    handle: node.handle,
    name: node.title,
    brand: node.vendor || 'Shopify Merchant',
    category: node.productType || 'Shopify Store',
    description: node.description || '',
    price: priceAmount,
    mrp: mrpAmount > priceAmount ? mrpAmount : priceAmount,
    currency,
    stock_quantity: node.availableForSale ? 12 : 0,
    availableForSale: Boolean(node.availableForSale),
    rating: null,
    review_count: null,
    image_url: images[0] || null,
    images,
    source_url: productUrl,
    marketplace: status?.configured ? env.shopifyStoreDomain : 'Shopify (mock.shop)',
    seller: node.vendor || storeHost,
    sourceMode: status?.mode || 'mock_shop',
    features: (firstVariant?.selectedOptions || []).map((o) => `${o.name}: ${o.value}`),
    specs: {
      Store: storeHost,
      Handle: node.handle,
      ...(firstVariant?.selectedOptions || []).reduce((acc, opt) => {
        acc[opt.name] = opt.value;
        return acc;
      }, {}),
    },
    variants: variants.map((v) => ({
      id: v.id,
      title: v.title,
      availableForSale: Boolean(v.availableForSale),
      price: Number(v.price?.amount ?? priceAmount),
      compareAtPrice: v.compareAtPrice?.amount ? Number(v.compareAtPrice.amount) : null,
      currency: v.price?.currencyCode || currency,
      imageUrl: v.image?.url || null,
      options: (v.selectedOptions || []).reduce((acc, opt) => {
        acc[opt.name] = opt.value;
        return acc;
      }, {}),
    })),
  };
}

export async function fetchShopifyProducts({ query = '', limit = 12 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 30);
  const gql = `
    query GetProducts($first: Int!, $query: String) {
      products(first: $first, query: $query) {
        edges {
          node {
            ${PRODUCT_CARD_FRAGMENT}
          }
        }
      }
    }
  `;
  const { data, status } = await shopifyGraphQL(gql, {
    first: safeLimit,
    query: query.trim() || null,
  });
  const products = (data?.products?.edges || []).map((e) =>
    normalizeShopifyProduct(e.node, status)
  );
  return { products, status };
}

export async function fetchShopifyProduct(handleOrId) {
  const cleanHandle = String(handleOrId || '').replace(/^shopify-/, '');
  const gql = `
    query GetProductByHandle($handle: String!) {
      product(handle: $handle) {
        ${PRODUCT_CARD_FRAGMENT}
      }
    }
  `;
  const { data, status } = await shopifyGraphQL(gql, { handle: cleanHandle });
  if (!data?.product) return { product: null, status };
  return { product: normalizeShopifyProduct(data.product, status), status };
}

export async function createShopifyCart({ variantId, quantity = 1 }) {
  if (!variantId) {
    throw new Error('variantId is required to create a Shopify cart.');
  }
  const gql = `
    mutation CreateShopifyCart($lines: [CartLineInput!]!) {
      cartCreate(input: { lines: $lines }) {
        cart {
          id
          checkoutUrl
          totalQuantity
          cost {
            totalAmount {
              amount
              currencyCode
            }
          }
        }
        userErrors {
          field
          message
        }
      }
    }
  `;
  const { data, status } = await shopifyGraphQL(gql, {
    lines: [{ merchandiseId: variantId, quantity: Math.max(1, Number(quantity) || 1) }],
  });

  const payload = data?.cartCreate;
  if (Array.isArray(payload?.userErrors) && payload.userErrors.length > 0) {
    throw new Error(payload.userErrors.map((e) => e.message).join('; '));
  }
  if (!payload?.cart) {
    throw new Error('Shopify cartCreate returned no cart.');
  }

  return {
    cartId: payload.cart.id,
    checkoutUrl: payload.cart.checkoutUrl,
    totalQuantity: payload.cart.totalQuantity,
    totalAmount: payload.cart.cost?.totalAmount || null,
    status,
  };
}
