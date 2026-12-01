export interface Offer {
  listing_id: string;
  marketplace: string;
  seller: string;
  product_price: number;
  original_price?: number | null;
  discount_pct: number;
  shipping_cost: number | null;
  total_estimated_cost: number;
  missing_cost_info: boolean;
  cost_disclaimer?: string | null;
  currency: string;
  availability: string;
  delivery_estimate?: string | null;
  rating?: number | null;
  review_count?: number | null;
  data_source: string;
  collected_at: string;
  source_url: string;
  rank: number;
  is_best_deal: boolean;
  deal_label?: string | null;
  price_difference_vs_best: number;
  price_history?: { date: string; price: number }[];
}

export interface ComparisonSummary {
  best_deal_marketplace: string | null;
  best_total_cost: number | null;
  highest_total_cost: number | null;
  potential_savings: number;
  savings_percentage: number;
  claim: string;
  sources_checked: number;
}

export interface ComparisonResult {
  product: {
    id: string;
    canonical_name: string;
    brand: string;
    model: string;
    gtin?: string | null;
    category: string;
    image_url?: string | null;
    description?: string | null;
    specifications?: Record<string, string>;
  };
  offers: Offer[];
  summary: ComparisonSummary;
}

export interface ProductVariantOption {
  label: string;
  targetProductId?: string;
  shopifyVariantId?: string;
  price?: number;
  currency?: string;
  availableForSale?: boolean;
  imageUrl?: string | null;
  attributes: Record<string, string>;
}

export interface UnifiedProduct {
  id: string;
  name: string;
  brand: string;
  model: string;
  gtin?: string | null;
  category: string;
  description: string;
  images: string[];
  currentPrice: number;
  originalPrice?: number | null;
  discountPct?: number | null;
  currency: string;
  marketplace: string;
  seller: string;
  sellerUrl?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
  availability: string;
  stockQuantity?: number | null;
  deliveryEstimate?: string | null;
  shippingCost?: number | null;
  lastUpdated?: string | null;
  specifications: Record<string, string>;
  features: string[];
  variants: ProductVariantOption[];
  offers: Offer[];
  summary?: ComparisonSummary | null;
  supportsDirectOrder: boolean;
  isShopifyProduct?: boolean;
  shopifyHandle?: string;
}

export const FASTAPI_URL =
  import.meta.env.VITE_FASTAPI_URL ||
  (import.meta.env.DEV ? 'http://localhost:8000' : '');

export const DEMO_FALLBACK_CATALOG: ComparisonResult[] = [
  {
    product: {
      id: 'prod-iphone-16-128',
      canonical_name: 'Apple iPhone 16 128GB',
      brand: 'Apple',
      model: 'iPhone 16',
      gtin: '0195949821615',
      category: 'Smartphones',
      image_url: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80',
      description: '6.1-inch Super Retina XDR display, A18 chip, 48MP Fusion camera, 128GB storage.',
      specifications: { storage: '128GB', ram: '8GB', color: 'Black', display: '6.1-inch Super Retina XDR' },
    },
    offers: [
      {
        listing_id: 'demo-flipkart-ip16',
        marketplace: 'Flipkart',
        seller: 'SuperComNet',
        product_price: 74999,
        original_price: 79900,
        discount_pct: 6.1,
        shipping_cost: 199,
        total_estimated_cost: 75198,
        missing_cost_info: false,
        currency: 'INR',
        availability: 'In Stock',
        delivery_estimate: '3 days',
        rating: 4.6,
        review_count: 2110,
        data_source: 'demo',
        collected_at: new Date().toISOString(),
        source_url: 'https://www.flipkart.com/apple-iphone-16-black-128-gb/p/itm6b',
        rank: 1,
        is_best_deal: true,
        deal_label: 'BEST DEAL',
        price_difference_vs_best: 0,
        price_history: [
          { date: 'Nov 10', price: 76799 },
          { date: 'Nov 17', price: 76199 },
          { date: 'Nov 24', price: 75499 },
          { date: 'Dec 01', price: 74999 },
        ],
      },
      {
        listing_id: 'demo-amazon-ip16',
        marketplace: 'Amazon.in',
        seller: 'Appario Retail',
        product_price: 75999,
        original_price: 79900,
        discount_pct: 4.9,
        shipping_cost: 99,
        total_estimated_cost: 76098,
        missing_cost_info: false,
        currency: 'INR',
        availability: 'In Stock',
        delivery_estimate: '2 days',
        rating: 4.7,
        review_count: 1420,
        data_source: 'demo',
        collected_at: new Date().toISOString(),
        source_url: 'https://www.amazon.in/dp/B0DGJ7CR2Y',
        rank: 2,
        is_best_deal: false,
        price_difference_vs_best: 900,
        price_history: [
          { date: 'Nov 10', price: 77799 },
          { date: 'Nov 17', price: 77199 },
          { date: 'Nov 24', price: 76499 },
          { date: 'Dec 01', price: 75999 },
        ],
      },
      {
        listing_id: 'demo-croma-ip16',
        marketplace: 'Croma',
        seller: 'Croma Official',
        product_price: 76499,
        original_price: 79900,
        discount_pct: 4.3,
        shipping_cost: 0,
        total_estimated_cost: 76499,
        missing_cost_info: false,
        currency: 'INR',
        availability: 'In Stock',
        delivery_estimate: 'Next Day',
        rating: 4.8,
        review_count: 410,
        data_source: 'demo',
        collected_at: new Date().toISOString(),
        source_url: 'https://www.croma.com/apple-iphone-16-128gb/p/309721',
        rank: 3,
        is_best_deal: false,
        price_difference_vs_best: 1301,
        price_history: [
          { date: 'Nov 10', price: 78299 },
          { date: 'Nov 17', price: 77699 },
          { date: 'Nov 24', price: 76999 },
          { date: 'Dec 01', price: 76499 },
        ],
      },
    ],
    summary: {
      best_deal_marketplace: 'Flipkart',
      best_total_cost: 75198,
      highest_total_cost: 76499,
      potential_savings: 1301,
      savings_percentage: 1.7,
      claim: 'Lowest price among the sources checked.',
      sources_checked: 3,
    },
  },
  {
    product: {
      id: 'prod-iphone-16-256',
      canonical_name: 'Apple iPhone 16 256GB',
      brand: 'Apple',
      model: 'iPhone 16',
      gtin: '0195949821622',
      category: 'Smartphones',
      image_url: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80',
      description: '6.1-inch Super Retina XDR display, A18 chip, 48MP Fusion camera, 256GB storage.',
      specifications: { storage: '256GB', ram: '8GB', color: 'Ultramarine', display: '6.1-inch Super Retina XDR' },
    },
    offers: [
      {
        listing_id: 'demo-amazon-ip16-256',
        marketplace: 'Amazon.in',
        seller: 'Appario Retail',
        product_price: 84999,
        original_price: 89900,
        discount_pct: 5.5,
        shipping_cost: 0,
        total_estimated_cost: 84999,
        missing_cost_info: false,
        currency: 'INR',
        availability: 'In Stock',
        delivery_estimate: '2 days',
        rating: 4.8,
        review_count: 890,
        data_source: 'demo',
        collected_at: new Date().toISOString(),
        source_url: 'https://www.amazon.in/dp/B0DGJ7CR256',
        rank: 1,
        is_best_deal: true,
        deal_label: 'BEST DEAL',
        price_difference_vs_best: 0,
        price_history: [
          { date: 'Nov 10', price: 86999 },
          { date: 'Dec 01', price: 84999 },
        ],
      },
    ],
    summary: {
      best_deal_marketplace: 'Amazon.in',
      best_total_cost: 84999,
      highest_total_cost: 84999,
      potential_savings: 0,
      savings_percentage: 0,
      claim: 'Lowest price among the sources checked.',
      sources_checked: 1,
    },
  },
  {
    product: {
      id: 'prod-dell-inspiron-15',
      canonical_name: 'Dell Inspiron 15 3530 Laptop (16GB/512GB)',
      brand: 'Dell',
      model: 'Inspiron 3530',
      gtin: '0884116451234',
      category: 'Laptops',
      image_url: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=600&q=80',
      description: 'Intel Core i5-1335U, 16GB DDR4, 512GB SSD, 120Hz display for programming.',
      specifications: { storage: '512GB', ram: '16GB', color: 'Platinum Silver' },
    },
    offers: [
      {
        listing_id: 'demo-amazon-dell',
        marketplace: 'Amazon.in',
        seller: 'Clicktech Retail',
        product_price: 48990,
        original_price: 62990,
        discount_pct: 22.2,
        shipping_cost: 0,
        total_estimated_cost: 48990,
        missing_cost_info: false,
        currency: 'INR',
        availability: 'In Stock',
        delivery_estimate: '2 days',
        rating: 4.5,
        review_count: 1120,
        data_source: 'demo',
        collected_at: new Date().toISOString(),
        source_url: 'https://www.amazon.in/dp/B0DELL3530',
        rank: 1,
        is_best_deal: true,
        deal_label: 'BEST DEAL',
        price_difference_vs_best: 0,
        price_history: [
          { date: 'Nov 10', price: 50790 },
          { date: 'Nov 17', price: 50190 },
          { date: 'Nov 24', price: 49490 },
          { date: 'Dec 01', price: 48990 },
        ],
      },
      {
        listing_id: 'demo-flipkart-dell',
        marketplace: 'Flipkart',
        seller: 'SVPeripherals',
        product_price: 49490,
        original_price: 62990,
        discount_pct: 21.4,
        shipping_cost: 199,
        total_estimated_cost: 49689,
        missing_cost_info: false,
        currency: 'INR',
        availability: 'In Stock',
        delivery_estimate: '3 days',
        rating: 4.4,
        review_count: 830,
        data_source: 'demo',
        collected_at: new Date().toISOString(),
        source_url: 'https://www.flipkart.com/dell-inspiron-3530/p/itmdell',
        rank: 2,
        is_best_deal: false,
        price_difference_vs_best: 699,
        price_history: [
          { date: 'Nov 10', price: 51290 },
          { date: 'Nov 17', price: 50690 },
          { date: 'Nov 24', price: 49990 },
          { date: 'Dec 01', price: 49490 },
        ],
      },
    ],
    summary: {
      best_deal_marketplace: 'Amazon.in',
      best_total_cost: 48990,
      highest_total_cost: 49689,
      potential_savings: 699,
      savings_percentage: 1.4,
      claim: 'Lowest price among the sources checked.',
      sources_checked: 2,
    },
  },
];

function buildVariantLabel(specs: Record<string, string>, fallbackModel: string): string {
  const parts = [specs.storage, specs.ram, specs.color, specs.size].filter(Boolean);
  return parts.length > 0 ? parts.join(' • ') : fallbackModel;
}

export function fromComparisonResult(
  comp: ComparisonResult,
  siblingProducts: ComparisonResult[] = []
): UnifiedProduct {
  const p = comp.product;
  const bestOffer = comp.offers.find((o) => o.is_best_deal) || comp.offers[0] || null;
  const specs = p.specifications || {};

  // Build variant links from same model/brand sibling products if available
  const siblings = siblingProducts.filter(
    (s) => s.product.brand === p.brand && s.product.model === p.model
  );
  const variants: ProductVariantOption[] =
    siblings.length > 0
      ? siblings.map((s) => ({
          label: buildVariantLabel(s.product.specifications || {}, s.product.canonical_name),
          targetProductId: s.product.id,
          attributes: s.product.specifications || {},
        }))
      : [
          {
            label: buildVariantLabel(specs, p.model || p.canonical_name),
            targetProductId: p.id,
            attributes: specs,
          },
        ];

  const currentPrice = bestOffer?.product_price ?? comp.summary?.best_total_cost ?? 0;
  const originalPrice = bestOffer?.original_price ?? null;
  const discountPct =
    bestOffer?.discount_pct && bestOffer.discount_pct > 0
      ? bestOffer.discount_pct
      : originalPrice && originalPrice > currentPrice
      ? Number((((originalPrice - currentPrice) / originalPrice) * 100).toFixed(1))
      : null;

  return {
    id: p.id,
    name: p.canonical_name,
    brand: p.brand,
    model: p.model,
    gtin: p.gtin ?? null,
    category: p.category,
    description: p.description || '',
    images: p.image_url ? [p.image_url] : [],
    currentPrice,
    originalPrice,
    discountPct,
    currency: bestOffer?.currency || 'INR',
    marketplace: bestOffer?.marketplace || 'SupportX Multi-Marketplace',
    seller: bestOffer?.seller || 'Verified Marketplace Seller',
    sellerUrl: bestOffer?.source_url || null,
    rating: bestOffer?.rating ?? null,
    reviewCount: bestOffer?.review_count ?? null,
    availability: bestOffer?.availability || 'Unavailable',
    stockQuantity: null,
    deliveryEstimate: bestOffer?.delivery_estimate ?? null,
    shippingCost: bestOffer?.shipping_cost ?? null,
    lastUpdated: bestOffer?.collected_at ?? null,
    specifications: specs,
    features: Object.entries(specs).map(([k, v]) => `${k}: ${v}`),
    variants,
    offers: comp.offers || [],
    summary: comp.summary || null,
    supportsDirectOrder: true,
  };
}

export interface ExpressProductShape {
  id: string;
  name: string;
  brand?: string;
  category?: string;
  description?: string;
  price: number;
  mrp?: number | null;
  stock_quantity?: number | null;
  rating?: number | null;
  review_count?: number | null;
  features?: string[];
  specs?: Record<string, string>;
  image_url?: string | null;
  images?: string[];
  seller?: string;
  marketplace?: string;
  source_url?: string;
  variants?: Array<{
    id: string;
    title: string;
    availableForSale?: boolean;
    price?: number;
    compareAtPrice?: number | null;
    currency?: string;
    imageUrl?: string | null;
    options?: Record<string, string>;
  }>;
  handle?: string;
  availableForSale?: boolean;
  currency?: string;
}

export function fromExpressProduct(prod: ExpressProductShape): UnifiedProduct {
  const isShopify = prod.id.startsWith('shopify-') || Boolean(prod.handle);
  const price = Number(prod.price || 0);
  const mrp = prod.mrp ? Number(prod.mrp) : null;
  const currency = prod.currency || 'INR';
  const discountPct = mrp && mrp > price ? Number((((mrp - price) / mrp) * 100).toFixed(1)) : null;
  const specs = prod.specs || {};
  const stockQty = typeof prod.stock_quantity === 'number' ? prod.stock_quantity : null;
  const availability = isShopify
    ? prod.availableForSale === false
      ? 'Out of Stock'
      : 'In Stock (Shopify)'
    : stockQty === null
    ? 'Unavailable'
    : stockQty > 5
    ? 'In Stock'
    : stockQty > 0
    ? `Low Stock (${stockQty} left)`
    : 'Out of Stock';

  const primaryImages =
    Array.isArray(prod.images) && prod.images.length > 0
      ? prod.images
      : prod.image_url
      ? [prod.image_url]
      : [];

  const syntheticOffer: Offer = {
    listing_id: `sx-listing-${prod.id}`,
    marketplace: prod.marketplace || (isShopify ? 'Shopify Storefront' : 'SupportX Store'),
    seller: prod.seller || `${prod.brand || 'SupportX'} Official Store`,
    product_price: price,
    original_price: mrp,
    discount_pct: discountPct || 0,
    shipping_cost: isShopify ? null : price >= 999 ? 0 : 49,
    total_estimated_cost: price + (isShopify || price >= 999 ? 0 : 49),
    missing_cost_info: isShopify,
    cost_disclaimer: isShopify ? 'Shipping & taxes calculated at Shopify checkout.' : null,
    currency,
    availability,
    delivery_estimate: stockQty && stockQty > 0 ? '2-4 business days' : null,
    rating: prod.rating ?? null,
    review_count: prod.review_count ?? null,
    data_source: isShopify ? 'live' : 'cached',
    collected_at: new Date().toISOString(),
    source_url: prod.source_url || '',
    rank: 1,
    is_best_deal: true,
    deal_label: 'BEST DEAL',
    price_difference_vs_best: 0,
  };

  const mappedVariants: ProductVariantOption[] =
    Array.isArray(prod.variants) && prod.variants.length > 0
      ? prod.variants.map((v) => ({
          label: v.title === 'Default Title' ? 'Standard' : v.title,
          targetProductId: prod.id,
          shopifyVariantId: v.id,
          price: v.price,
          currency: v.currency || currency,
          availableForSale: v.availableForSale,
          imageUrl: v.imageUrl,
          attributes: v.options || {},
        }))
      : [
          {
            label: buildVariantLabel(specs, 'Standard Edition'),
            targetProductId: prod.id,
            attributes: specs,
          },
        ];

  return {
    id: prod.id,
    name: prod.name,
    brand: prod.brand || 'SupportX',
    model: specs.model || prod.name,
    gtin: null,
    category: prod.category || 'Electronics',
    description: prod.description || '',
    images: primaryImages,
    currentPrice: price,
    originalPrice: mrp,
    discountPct,
    currency,
    marketplace: prod.marketplace || (isShopify ? 'Shopify Storefront' : 'SupportX Store'),
    seller: prod.seller || `${prod.brand || 'SupportX'} Official Store`,
    sellerUrl: prod.source_url || null,
    rating: prod.rating ?? null,
    reviewCount: prod.review_count ?? null,
    availability,
    stockQuantity: stockQty,
    deliveryEstimate: stockQty && stockQty > 0 ? '2-4 business days' : null,
    shippingCost: isShopify ? null : price >= 999 ? 0 : 49,
    lastUpdated: new Date().toISOString(),
    specifications: specs,
    features: Array.isArray(prod.features) ? prod.features : [],
    variants: mappedVariants,
    offers: [syntheticOffer],
    summary: {
      best_deal_marketplace: syntheticOffer.marketplace,
      best_total_cost: syntheticOffer.total_estimated_cost,
      highest_total_cost: syntheticOffer.total_estimated_cost,
      potential_savings: 0,
      savings_percentage: 0,
      claim: 'Lowest price among the sources checked.',
      sources_checked: 1,
    },
    supportsDirectOrder: isShopify ? prod.availableForSale !== false : stockQty === null ? true : stockQty > 0,
    isShopifyProduct: isShopify,
    shopifyHandle: prod.handle || (isShopify ? prod.id.replace(/^shopify-/, '') : undefined),
  };
}

export function formatINR(amount?: number | null, currency = 'INR'): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return 'Unavailable';
  const symbol = currency === 'USD' ? '$' : '₹';
  return `${symbol}${Number(amount).toLocaleString('en-IN')}`;
}

export const EXPRESS_FALLBACK_PRODUCTS: ExpressProductShape[] = [
  {
    id: '22222222-2222-2222-2222-222222222201',
    name: 'boAt Rockerz 550 ANC Wireless Headphones',
    brand: 'boAt',
    category: 'Audio',
    description: 'Over-ear wireless Bluetooth 5.3 headphones with 40dB Hybrid ANC, 50mm drivers, and 45-hour playback.',
    price: 2499,
    mrp: 4999,
    stock_quantity: 34,
    rating: 4.6,
    review_count: 1284,
    features: ['40dB Active Noise Cancellation', '45 Hours Battery', 'Bluetooth 5.3'],
    specs: { driver: '50mm', battery: '45h', bluetooth: '5.3', weight: '245g' },
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '22222222-2222-2222-2222-222222222202',
    name: 'Soundcore Q20i Hybrid ANC Headphones',
    brand: 'Anker Soundcore',
    category: 'Audio',
    description: 'Hi-Res wireless over-ear headphones with BassUp technology, transparency mode, and multipoint connectivity.',
    price: 2899,
    mrp: 5499,
    stock_quantity: 18,
    rating: 4.8,
    review_count: 940,
    features: ['Hi-Res Audio', '40h ANC Playtime', 'Multipoint Bluetooth'],
    specs: { driver: '40mm', battery: '40h ANC / 60h Normal', bluetooth: '5.0', weight: '259g' },
    image_url: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '22222222-2222-2222-2222-222222222203',
    name: 'Sony WH-CH720N Noise Cancelling Headphones',
    brand: 'Sony',
    category: 'Audio',
    description: 'Lightweight wireless ANC headphones powered by Sony Integrated Processor V1 with crystal-clear voice pickup.',
    price: 8990,
    mrp: 14990,
    stock_quantity: 12,
    rating: 4.9,
    review_count: 2110,
    features: ['Sony V1 Processor ANC', '35 Hours Battery', '192g Ultra Light'],
    specs: { driver: '30mm', battery: '35h', bluetooth: '5.2', weight: '192g' },
    image_url: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '22222222-2222-2222-2222-222222222204',
    name: 'Noise Buds VS104 Pro TWS Earbuds',
    brand: 'Noise',
    category: 'Audio',
    description: 'True wireless earbuds with Quad Mic ENC, 40-hour total playtime, and 45ms low-latency gaming mode.',
    price: 1499,
    mrp: 3499,
    stock_quantity: 65,
    rating: 4.4,
    review_count: 3420,
    features: ['Quad Mic ENC', '40h Total Playtime', 'Instacharge 10m=150m'],
    specs: { driver: '14.2mm', battery: '40h', bluetooth: '5.3', water_resistance: 'IPX5' },
    image_url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '22222222-2222-2222-2222-222222222205',
    name: 'Amazfit GTS 4 Mini Smart Watch',
    brand: 'Amazfit',
    category: 'Wearables',
    description: 'Ultra-slim AMOLED smartwatch with built-in 5-satellite GPS, 120+ sports modes, and 15-day battery life.',
    price: 6999,
    mrp: 10999,
    stock_quantity: 22,
    rating: 4.7,
    review_count: 780,
    features: ['1.65-inch AMOLED', 'Built-in GPS', '15-Day Battery'],
    specs: { display: '1.65 AMOLED', battery: '15 days', water_resistance: '5 ATM', gps: '5-Satellite' },
    image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '22222222-2222-2222-2222-222222222206',
    name: 'Fire-Boltt Phoenix AMOLED Smartwatch',
    brand: 'Fire-Boltt',
    category: 'Wearables',
    description: 'Bluetooth calling smartwatch with stainless steel design, 1.43-inch AMOLED display, and AI voice assistant.',
    price: 2199,
    mrp: 7999,
    stock_quantity: 41,
    rating: 4.3,
    review_count: 1890,
    features: ['1.43-inch AMOLED', 'Bluetooth Calling', '110+ Sports Modes'],
    specs: { display: '1.43 AMOLED', battery: '7 days', water_resistance: 'IP68' },
    image_url: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '22222222-2222-2222-2222-222222222207',
    name: 'Keychron K2 V2 Wireless Mechanical Keyboard',
    brand: 'Keychron',
    category: 'Accessories',
    description: 'Compact 75% hot-swappable wireless mechanical keyboard with Gateron Brown switches for Mac and Windows.',
    price: 7499,
    mrp: 8999,
    stock_quantity: 15,
    rating: 4.9,
    review_count: 612,
    features: ['Hot-Swappable', 'Gateron Brown Switches', 'Connects 3 Devices'],
    specs: { layout: '75%', switches: 'Gateron Brown', connectivity: 'Bluetooth 5.1 / USB-C' },
    image_url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '22222222-2222-2222-2222-222222222208',
    name: 'Logitech MX Master 3S Wireless Mouse',
    brand: 'Logitech',
    category: 'Accessories',
    description: 'Ergonomic productivity mouse with 8000 DPI Darkfield sensor, quiet clicks, and MagSpeed electromagnetic scroll.',
    price: 8995,
    mrp: 10995,
    stock_quantity: 19,
    rating: 4.9,
    review_count: 1520,
    features: ['8000 DPI Track-on-Glass', 'Quiet Clicks', 'MagSpeed Scroll'],
    specs: { dpi: '8000', battery: '70 days', connectivity: 'Logi Bolt / Bluetooth' },
    image_url: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '22222222-2222-2222-2222-222222222209',
    name: 'Anker 65W GaN Prime 3-Port Fast Charger',
    brand: 'Anker',
    category: 'Accessories',
    description: 'Compact GaN II 3-port USB-C & USB-A wall charger with PowerIQ 4.0 dynamic power distribution for laptops & phones.',
    price: 2799,
    mrp: 4499,
    stock_quantity: 47,
    rating: 4.8,
    review_count: 530,
    features: ['65W GaN II', '2x USB-C + 1x USB-A', 'ActiveShield 2.0'],
    specs: { wattage: '65W', ports: '3', tech: 'GaN II' },
    image_url: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '22222222-2222-2222-2222-222222222210',
    name: 'Philips Smart Wi-Fi LED Desk Lamp',
    brand: 'Philips',
    category: 'Smart Home',
    description: 'EyeComfort stepless dimming desk lamp with tunable warm-to-cool white presets and app/voice control.',
    price: 2499,
    mrp: 3495,
    stock_quantity: 0,
    rating: 4.5,
    review_count: 410,
    features: ['Wi-Fi & Voice Control', 'EyeComfort Flicker-Free', 'Stepless Dimming'],
    specs: { power: '9W LED', connectivity: 'Wi-Fi 2.4GHz', lumens: '800 lm' },
    image_url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80',
  },
];

export function matchFallbackCatalogForChat(message: string): {
  reply: string;
  products: ExpressProductShape[];
} {
  const lower = message.toLowerCase();
  const priceMatch = message.match(/(?:under|below|less than|within|max|budget|upto|up to)\s*[₹rs.\s]*([\d,]+)/i);
  const maxPrice = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : null;

  // Check if user named a specific product (e.g. "Explain complete details, specs, and pros and cons for Soundcore Q20i...")
  const specificMatch = EXPRESS_FALLBACK_PRODUCTS.find((p) => {
    const words = p.name.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const hits = words.filter((w) => lower.includes(w));
    return hits.length >= 2 || (p.brand && lower.includes(p.brand.toLowerCase()));
  });

  if (
    specificMatch &&
    /\b(explain|details|specs|specifications|pros|cons|features|warranty|buy|order|purchase)\b/i.test(lower)
  ) {
    const specLines = Object.entries(specificMatch.specs || {})
      .map(([k, v]) => `• ${k}: ${v}`)
      .join('\n');
    const featLines = (specificMatch.features || []).map((f) => `✓ ${f}`).join('\n');
    const buyHint = /\b(buy|order|purchase)\b/i.test(lower)
      ? `\n\nClick **Buy** on the card below to choose quantity, shipping address, and complete your Demo Order.`
      : '';
    return {
      reply:
        `**${specificMatch.name}** (${specificMatch.brand || 'SupportX'}) — **₹${specificMatch.price.toLocaleString('en-IN')}**` +
        `${specificMatch.mrp ? ` (MRP ₹${specificMatch.mrp.toLocaleString('en-IN')})` : ''}\n` +
        `Rating: ${specificMatch.rating ?? 'N/A'}★ • Stock: ${specificMatch.stock_quantity ?? 0} available\n\n` +
        `${specificMatch.description || ''}\n\n` +
        (specLines ? `**Specifications:**\n${specLines}\n\n` : '') +
        (featLines ? `**Key Pros & Highlights:**\n${featLines}` : '') +
        buyHint,
      products: [specificMatch],
    };
  }

  let candidates = EXPRESS_FALLBACK_PRODUCTS.filter((p) => (p.stock_quantity ?? 0) > 0);
  if (maxPrice) {
    candidates = candidates.filter((p) => p.price <= maxPrice);
  }
  if (/headphone|earbud|audio|anc|tws/i.test(lower)) {
    candidates = candidates.filter((p) => p.category === 'Audio');
  } else if (/watch|smartwatch|wearable/i.test(lower)) {
    candidates = candidates.filter((p) => p.category === 'Wearables');
  } else if (/keyboard|mouse|charger|accessor/i.test(lower)) {
    candidates = candidates.filter((p) => p.category === 'Accessories');
  } else if (/lamp|smart home/i.test(lower)) {
    candidates = EXPRESS_FALLBACK_PRODUCTS.filter((p) => p.category === 'Smart Home');
  }

  if (candidates.length === 0) {
    candidates = EXPRESS_FALLBACK_PRODUCTS.filter((p) => (p.stock_quantity ?? 0) > 0);
  }

  const chosen = candidates.slice(0, 6);
  const lines = chosen.map((p, idx) => {
    const feats = (p.features || []).slice(0, 3).join(' • ');
    return (
      `${idx + 1}. **${p.name}** (${p.brand}) — **₹${p.price.toLocaleString('en-IN')}** (MRP ₹${(p.mrp || p.price).toLocaleString('en-IN')}, Rating: ${p.rating}★, Stock: ${p.stock_quantity} left)\n` +
      `   ${p.description}\n` +
      `   *Key Highlights:* ${feats}`
    );
  });

  return {
    reply: `Here is the matching list of products${maxPrice ? ` under ₹${maxPrice.toLocaleString('en-IN')}` : ''} from our catalog:\n\n${lines.join('\n\n')}`,
    products: chosen,
  };
}

export function toComparisonResult(u: UnifiedProduct): ComparisonResult {
  return {
    product: {
      id: u.id,
      canonical_name: u.name,
      brand: u.brand,
      model: u.model,
      gtin: u.gtin,
      category: u.category,
      image_url: u.images[0] || null,
      description: u.description,
      specifications: u.specifications,
    },
    offers: u.offers,
    summary: u.summary || {
      best_deal_marketplace: u.marketplace,
      best_total_cost: u.currentPrice,
      highest_total_cost: u.currentPrice,
      potential_savings: 0,
      savings_percentage: 0,
      claim: 'Lowest price among the sources checked.',
      sources_checked: u.offers.length,
    },
  };
}

export function searchUnifiedCatalogForCompare(
  searchTerm: string,
  marketplace: string,
  maxPrice: string,
  storeProducts: UnifiedProduct[]
): ComparisonResult[] {
  const tokens = searchTerm
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 1);

  const maxBudget = maxPrice ? Number(maxPrice) : null;
  const baseList: UnifiedProduct[] =
    storeProducts.length > 0
      ? storeProducts
      : [
          ...DEMO_FALLBACK_CATALOG.map((c) => fromComparisonResult(c, DEMO_FALLBACK_CATALOG)),
          ...EXPRESS_FALLBACK_PRODUCTS.map((p) => fromExpressProduct(p)),
        ];

  return baseList
    .filter((item) => {
      if (maxBudget !== null && !Number.isNaN(maxBudget) && item.currentPrice > maxBudget) {
        return false;
      }
      if (marketplace !== 'all') {
        const hasMarketplace = item.offers.some(
          (o) => o.marketplace.toLowerCase() === marketplace.toLowerCase()
        );
        if (!hasMarketplace) return false;
      }
      if (tokens.length === 0) return true;
      const hay = `${item.name} ${item.brand} ${item.category} ${item.description}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok)) || tokens.some((tok) => hay.includes(tok));
    })
    .map(toComparisonResult);
}
