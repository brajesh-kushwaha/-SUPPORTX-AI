import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Search,
  Sparkles,
  ExternalLink,
  Award,
  TrendingDown,
  ShieldCheck,
  RefreshCw,
  Star,
  AlertCircle,
  X,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const FASTAPI_URL = import.meta.env.VITE_FASTAPI_URL || 'http://localhost:8000';

const QUICK_SEARCHES = [
  'iPhone 16 128GB',
  'Samsung Galaxy S25',
  'HP Pavilion Laptop',
  'Dell Inspiron Laptop',
  'Wireless Headphones',
  'Running Shoes',
];

interface Offer {
  listing_id: string;
  marketplace: string;
  seller: string;
  product_price: number;
  original_price?: number;
  discount_pct: number;
  shipping_cost: number | null;
  total_estimated_cost: number;
  missing_cost_info: boolean;
  cost_disclaimer?: string | null;
  currency: string;
  availability: string;
  delivery_estimate?: string;
  rating?: number;
  review_count?: number;
  data_source: string;
  collected_at: string;
  source_url: string;
  rank: number;
  is_best_deal: boolean;
  deal_label?: string | null;
  price_difference_vs_best: number;
  price_history?: { date: string; price: number }[];
}

interface ComparisonResult {
  product: {
    id: string;
    canonical_name: string;
    brand: string;
    model: string;
    gtin?: string;
    category: string;
    image_url?: string;
    description?: string;
    specifications?: Record<string, string>;
  };
  offers: Offer[];
  summary: {
    best_deal_marketplace: string | null;
    best_total_cost: number | null;
    highest_total_cost: number | null;
    potential_savings: number;
    savings_percentage: number;
    claim: string;
    sources_checked: number;
  };
}

const DEMO_FALLBACK_CATALOG: ComparisonResult[] = [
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
      specifications: { storage: '128GB', ram: '8GB', color: 'Black' },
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

export function ComparePage() {
  const [query, setQuery] = useState('iPhone 16 128GB');
  const [marketplace, setMarketplace] = useState('all');
  const [sort, setSort] = useState('lowest_price');
  const [maxPrice, setMaxPrice] = useState('');
  const [results, setResults] = useState<ComparisonResult[]>([]);
  const [selected, setSelected] = useState<ComparisonResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [dataNotice, setDataNotice] = useState('');
  const [buyConfirm, setBuyConfirm] = useState<Offer | null>(null);

  async function runSearch(searchTerm: string) {
    setLoading(true);
    setDataNotice('');
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.set('q', searchTerm);
      if (marketplace !== 'all') params.set('marketplace', marketplace);
      if (maxPrice) params.set('max_price', maxPrice);
      params.set('sort', sort);

      const res = await axios.get(`${FASTAPI_URL}/api/products/search?${params.toString()}`, {
        timeout: 4500,
      });
      const items = (res.data.results || []) as ComparisonResult[];
      setResults(items);
      setSelected(items[0] || null);
      if (items.length === 0) {
        setDataNotice(`No matches found for "${searchTerm}". Try one of the popular searches above.`);
      }
    } catch {
      // Fallback to clearly labelled local demo comparison data when FastAPI is offline
      const qLower = searchTerm.trim().toLowerCase();
      const filtered = DEMO_FALLBACK_CATALOG.filter(
        (item) =>
          !qLower ||
          item.product.canonical_name.toLowerCase().includes(qLower) ||
          item.product.brand.toLowerCase().includes(qLower) ||
          item.product.category.toLowerCase().includes(qLower)
      );
      const list = filtered.length ? filtered : DEMO_FALLBACK_CATALOG;
      setResults(list);
      setSelected(list[0]);
      setDataNotice('Showing clearly labelled demo comparison data (start FastAPI on :8000 for live Bright Data collection).');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runSearch(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marketplace, sort]);

  async function handleLiveCollect() {
    setLoading(true);
    try {
      const res = await axios.post(`${FASTAPI_URL}/api/products/collect`, {
        query,
        marketplaces: ['Amazon.in', 'Walmart', 'eBay'],
      });
      setDataNotice(res.data.message || 'Bright Data collection check completed.');
      await runSearch(query);
    } catch {
      setDataNotice('Bright Data live endpoint unavailable locally; preserved current valid results.');
      setLoading(false);
    }
  }

  // Merge price history across offers for Recharts
  const chartData = (() => {
    if (!selected || !selected.offers.length) return [];
    const baseDates = selected.offers[0].price_history?.map((h) => h.date) || [];
    return baseDates.map((date, idx) => {
      const row: Record<string, string | number> = { date };
      selected.offers.forEach((o) => {
        if (o.price_history && o.price_history[idx]) {
          row[o.marketplace] = o.price_history[idx].price;
        }
      });
      return row;
    });
  })();

  const LINE_COLORS = ['#7c3aed', '#06b6d4', '#10b981', '#f59e0b'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Search */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 text-white rounded-3xl p-6 sm:p-8 space-y-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 bg-cyan-500/15 px-3 py-1 rounded-full border border-cyan-400/30">
              <Sparkles className="w-3.5 h-3.5" /> Multi-Marketplace Price Comparison Engine
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">
              Compare Verified Marketplace Prices
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Total Estimated Cost = Product Price + Shipping + Fees. Exact variant matching prevents 128GB/256GB mismatches.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLiveCollect}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh via Bright Data
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="grid sm:grid-cols-12 gap-2.5"
        >
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search e.g. iPhone 16 128GB, Dell Inspiron Laptop..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-slate-900 text-sm focus:outline-none"
            />
          </div>
          <select
            value={marketplace}
            onChange={(e) => setMarketplace(e.target.value)}
            className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-white text-slate-900 text-sm"
          >
            <option value="all">All Marketplaces</option>
            <option value="Amazon.in">Amazon.in</option>
            <option value="Flipkart">Flipkart</option>
            <option value="Croma">Croma</option>
            <option value="eBay">eBay</option>
          </select>
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max ₹"
            className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-white text-slate-900 text-sm"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-white text-slate-900 text-sm"
          >
            <option value="lowest_price">Lowest Total Cost</option>
            <option value="highest_discount">Highest Discount</option>
            <option value="rating">Top Rated</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-1 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition"
          >
            Go
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {QUICK_SEARCHES.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuery(term);
                runSearch(term);
              }}
              className="text-xs px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-slate-100 border border-white/15 transition"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {dataNotice && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{dataNotice}</span>
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-3xl bg-slate-200 animate-pulse" />
      ) : selected ? (
        <div className="space-y-6">
          {/* Matched Product Selector Chips */}
          {results.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {results.map((r) => (
                <button
                  key={r.product.id}
                  type="button"
                  onClick={() => setSelected(r)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                    selected.product.id === r.product.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {r.product.canonical_name}
                </button>
              ))}
            </div>
          )}

          {/* Product Summary & Best Deal Callout */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 flex gap-4 items-start shadow-xs">
              <img
                src={selected.product.image_url}
                alt={selected.product.canonical_name}
                className="w-28 h-28 rounded-2xl object-cover bg-slate-100 shrink-0"
              />
              <div className="space-y-2 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600">
                  {selected.product.brand} • {selected.product.category}
                </span>
                <h2 className="text-lg font-extrabold text-slate-900 leading-snug">
                  {selected.product.canonical_name}
                </h2>
                <p className="text-xs text-slate-600">{selected.product.description}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Object.entries(selected.product.specifications || {}).map(([k, v]) => (
                    <span
                      key={k}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 capitalize"
                    >
                      {k}: {v}
                    </span>
                  ))}
                  {selected.product.gtin && (
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 font-mono">
                      GTIN: {selected.product.gtin}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-gradient-to-r from-emerald-50 via-cyan-50 to-indigo-50 rounded-3xl border border-emerald-200 p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">
                    <Award className="w-3.5 h-3.5" /> BEST DEAL • {selected.summary.best_deal_marketplace}
                  </span>
                  <p className="text-xs text-slate-600 mt-2 font-medium">{selected.summary.claim}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Lowest Verified Total</p>
                  <p className="text-3xl font-extrabold text-slate-900">
                    ₹{Number(selected.summary.best_total_cost || 0).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-emerald-200/70 text-xs">
                <div>
                  <p className="text-slate-500">Sources Checked</p>
                  <p className="font-bold text-slate-900">{selected.summary.sources_checked} Marketplaces</p>
                </div>
                <div>
                  <p className="text-slate-500">Potential Savings</p>
                  <p className="font-bold text-emerald-700 inline-flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> ₹
                    {Number(selected.summary.potential_savings || 0).toLocaleString('en-IN')} (
                    {selected.summary.savings_percentage}%)
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Match Verification</p>
                  <p className="font-bold text-slate-900 inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> Exact Variant
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Side-by-Side Comparison Table */}
          <div className="bg-white rounded-3xl border border-slate-200 overflow-x-auto shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="p-4">Rank &amp; Marketplace</th>
                  <th className="p-4">Seller</th>
                  <th className="p-4">Product Price</th>
                  <th className="p-4">Shipping</th>
                  <th className="p-4">Estimated Total</th>
                  <th className="p-4">Discount &amp; Rating</th>
                  <th className="p-4">Availability &amp; Freshness</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selected.offers.map((offer) => (
                  <tr key={offer.listing_id} className={offer.is_best_deal ? 'bg-emerald-50/40' : ''}>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">#{offer.rank} {offer.marketplace}</span>
                        {offer.is_best_deal && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                            BEST DEAL
                          </span>
                        )}
                      </div>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] uppercase">
                        {offer.data_source} data
                      </span>
                    </td>
                    <td className="p-4 font-medium text-slate-700">{offer.seller}</td>
                    <td className="p-4 font-semibold text-slate-900">
                      ₹{Number(offer.product_price).toLocaleString('en-IN')}
                    </td>
                    <td className="p-4 text-slate-700">
                      {offer.shipping_cost === null
                        ? 'Unknown'
                        : offer.shipping_cost === 0
                          ? 'Free'
                          : `₹${offer.shipping_cost}`}
                    </td>
                    <td className="p-4">
                      <p className="font-extrabold text-sm text-slate-900">
                        ₹{Number(offer.total_estimated_cost).toLocaleString('en-IN')}
                      </p>
                      {offer.missing_cost_info && (
                        <p className="text-[11px] text-amber-700 font-medium">
                          {offer.cost_disclaimer || 'Final checkout price may vary.'}
                        </p>
                      )}
                      {offer.price_difference_vs_best > 0 && (
                        <p className="text-[11px] text-slate-500">
                          +₹{offer.price_difference_vs_best.toLocaleString('en-IN')} vs best
                        </p>
                      )}
                    </td>
                    <td className="p-4">
                      <p className="text-emerald-700 font-semibold">{offer.discount_pct}% off</p>
                      <p className="text-amber-600 inline-flex items-center gap-1 mt-0.5">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {offer.rating ?? 'N/A'} (
                        {offer.review_count ?? 0})
                      </p>
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-slate-800">{offer.availability}</p>
                      <p className="text-[11px] text-slate-500">
                        Updated {new Date(offer.collected_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => setBuyConfirm(offer)}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-purple-600 text-white font-semibold inline-flex items-center gap-1.5 transition"
                      >
                        Buy Now <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Price History Chart */}
          {chartData.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-bold text-slate-900 text-sm">
                Marketplace Price History ({selected.product.canonical_name})
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                    <Tooltip />
                    <Legend />
                    {selected.offers.map((o, idx) => (
                      <Line
                        key={o.listing_id}
                        type="monotone"
                        dataKey={o.marketplace}
                        stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                        strokeWidth={2.5}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Official Seller Redirect Confirmation Modal (Never claims order placed!) */}
      {buyConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-lg">Confirm Seller Redirect</h3>
              <button
                type="button"
                onClick={() => setBuyConfirm(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <p className="font-bold text-slate-900">{selected?.product.canonical_name}</p>
              <p>
                Marketplace: <strong>{buyConfirm.marketplace}</strong> ({buyConfirm.seller})
              </p>
              <p>
                Estimated Total: <strong>₹{buyConfirm.total_estimated_cost.toLocaleString('en-IN')}</strong>
              </p>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              SupportX AI does not process payments or place orders directly. Confirming will open the official{' '}
              <strong>{buyConfirm.marketplace}</strong> product page in a new tab to complete checkout safely.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBuyConfirm(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <a
                href={buyConfirm.source_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setBuyConfirm(null)}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                Open Official Seller Page <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
