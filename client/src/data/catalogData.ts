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
}

export const FASTAPI_URL = import.meta.env.VITE_FASTAPI_URL || 'http://localhost:8000';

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
}

export function fromExpressProduct(prod: ExpressProductShape): UnifiedProduct {
  const price = Number(prod.price || 0);
  const mrp = prod.mrp ? Number(prod.mrp) : null;
  const discountPct = mrp && mrp > price ? Number((((mrp - price) / mrp) * 100).toFixed(1)) : null;
  const specs = prod.specs || {};
  const stockQty = typeof prod.stock_quantity === 'number' ? prod.stock_quantity : null;
  const availability =
    stockQty === null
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
    marketplace: prod.marketplace || 'SupportX Store',
    seller: prod.seller || `${prod.brand || 'SupportX'} Official Store`,
    product_price: price,
    original_price: mrp,
    discount_pct: discountPct || 0,
    shipping_cost: price >= 999 ? 0 : 49,
    total_estimated_cost: price + (price >= 999 ? 0 : 49),
    missing_cost_info: false,
    currency: 'INR',
    availability,
    delivery_estimate: stockQty && stockQty > 0 ? '2-4 business days' : null,
    rating: prod.rating ?? null,
    review_count: prod.review_count ?? null,
    data_source: 'cached',
    collected_at: new Date().toISOString(),
    source_url: prod.source_url || '',
    rank: 1,
    is_best_deal: true,
    deal_label: 'BEST DEAL',
    price_difference_vs_best: 0,
  };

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
    currency: 'INR',
    marketplace: prod.marketplace || 'SupportX Store',
    seller: prod.seller || `${prod.brand || 'SupportX'} Official Store`,
    sellerUrl: prod.source_url || null,
    rating: prod.rating ?? null,
    reviewCount: prod.review_count ?? null,
    availability,
    stockQuantity: stockQty,
    deliveryEstimate: stockQty && stockQty > 0 ? '2-4 business days' : null,
    shippingCost: price >= 999 ? 0 : 49,
    lastUpdated: null,
    specifications: specs,
    features: Array.isArray(prod.features) ? prod.features : [],
    variants: [
      {
        label: buildVariantLabel(specs, 'Standard Edition'),
        targetProductId: prod.id,
        attributes: specs,
      },
    ],
    offers: [syntheticOffer],
    summary: {
      best_deal_marketplace: 'SupportX Store',
      best_total_cost: syntheticOffer.total_estimated_cost,
      highest_total_cost: syntheticOffer.total_estimated_cost,
      potential_savings: 0,
      savings_percentage: 0,
      claim: 'Lowest price among the sources checked.',
      sources_checked: 1,
    },
    supportsDirectOrder: stockQty === null ? true : stockQty > 0,
  };
}

export function formatINR(amount?: number | null, currency = 'INR'): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return 'Unavailable';
  const symbol = currency === 'USD' ? '$' : '₹';
  return `${symbol}${Number(amount).toLocaleString('en-IN')}`;
}
