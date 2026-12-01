import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ArrowLeftRight, X } from 'lucide-react';
import api from '../services/api';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { EXPRESS_FALLBACK_PRODUCTS, formatINR } from '../data/catalogData';

const CATEGORIES = ['all', 'Audio', 'Wearables', 'Accessories', 'Smart Home'];

export function ShopPage({ onAskProductAI }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { recentlyViewed, registerExpressProducts } = useStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'rating');
  const [sourceFilter, setSourceFilter] = useState(searchParams.get('source') || 'all');
  const [shopifyInfo, setShopifyInfo] = useState(null);
  const [compareList, setCompareList] = useState([]);

  function filterFallbackCatalog() {
    let list = [...EXPRESS_FALLBACK_PRODUCTS];
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.brand || '').toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q)
      );
    }
    if (category !== 'all') {
      list = list.filter((p) => (p.category || '').toLowerCase() === category.toLowerCase());
    }
    if (maxPrice) {
      list = list.filter((p) => Number(p.price) <= Number(maxPrice));
    }
    if (sort === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') list.sort((a, b) => b.price - a.price);
    else list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return list;
  }

  async function fetchProducts() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      if (category !== 'all') params.set('category', category);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (sort) params.set('sort', sort);

      let expressItems = [];
      let shopifyItems = [];

      if (sourceFilter !== 'shopify') {
        try {
          const res = await api.get(`/products?${params.toString()}`);
          expressItems = Array.isArray(res.data?.products) ? res.data.products : filterFallbackCatalog();
        } catch {
          expressItems = filterFallbackCatalog();
        }
      }

      if (sourceFilter !== 'supportx') {
        try {
          const spParams = new URLSearchParams();
          if (query) spParams.set('q', query);
          spParams.set('limit', '12');
          const spRes = await api.get(`/shopify/products?${spParams.toString()}`);
          if (Array.isArray(spRes.data?.products)) {
            shopifyItems = spRes.data.products;
            setShopifyInfo({
              source: spRes.data.source,
              storeDomain: spRes.data.storeDomain,
            });
          }
        } catch {
          shopifyItems = [];
        }
      }

      let combined = [...expressItems, ...shopifyItems];
      if (category !== 'all') {
        combined = combined.filter(
          (p) => (p.category || '').toLowerCase() === category.toLowerCase() || sourceFilter === 'shopify'
        );
      }
      if (maxPrice) {
        combined = combined.filter((p) => Number(p.price) <= Number(maxPrice));
      }
      if (sort === 'price_asc') combined.sort((a, b) => Number(a.price) - Number(b.price));
      else if (sort === 'price_desc') combined.sort((a, b) => Number(b.price) - Number(a.price));

      setProducts(combined);
      registerExpressProducts(combined);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (query) nextParams.set('q', query);
    if (category !== 'all') nextParams.set('category', category);
    if (maxPrice) nextParams.set('maxPrice', maxPrice);
    if (sort) nextParams.set('sort', sort);
    if (sourceFilter !== 'all') nextParams.set('source', sourceFilter);
    setSearchParams(nextParams, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, maxPrice, sort, sourceFilter]);

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, sort, sourceFilter]);

  function toggleCompare(product) {
    setCompareList((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) return prev.filter((p) => p.id !== product.id);
      if (prev.length >= 3) return [...prev.slice(1), product];
      return [...prev, product];
    });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101D3A]">Product Catalog</h1>
          <p className="text-sm text-slate-500">
            Live inventory synced with Supabase & SupportX Sales Assistant Agent.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchProducts();
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search headphones, watch..."
              className="pl-9 pr-3 py-2 rounded-xl border border-cyan-200/80 text-sm bg-white w-56"
            />
          </div>
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max ₹"
            className="px-3 py-2 rounded-xl border border-cyan-200/80 text-sm bg-white w-28"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-2 rounded-xl border border-cyan-200/80 text-sm bg-white"
          >
            <option value="rating">Top Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filter
          </button>
        </form>
      </div>

      {/* Source & Category Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                category === cat
                  ? 'bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] text-white'
                  : 'bg-white border border-cyan-200/80 text-slate-700 hover:bg-[#F8FAFF]'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 bg-white border border-cyan-200 rounded-full p-1 text-xs">
          {[
            { id: 'all', label: 'All Sources' },
            { id: 'supportx', label: 'SupportX' },
            {
              id: 'shopify',
              label: shopifyInfo?.storeDomain ? `Shopify (${shopifyInfo.storeDomain})` : 'Shopify Storefront',
            },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSourceFilter(s.id)}
              className={`px-3 py-1 rounded-full font-semibold transition ${
                sourceFilter === s.id
                  ? 'bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white'
                  : 'text-[#101D3A] hover:bg-[#DDFBFF]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Side-by-side Compare Drawer */}
      {compareList.length > 0 && (
        <div className="bg-[#F8FAFF] border border-cyan-200/80 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#101D3A] inline-flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4" /> Comparing {compareList.length} Products
            </span>
            <div className="flex items-center gap-2">
              {compareList.length >= 2 && (
                <button
                  onClick={() =>
                    onAskProductAI(
                      `Compare ${compareList.map((p) => p.name).join(' vs ')} and tell me which fits best`
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-xs font-semibold hover:brightness-110"
                >
                  Ask Sales AI to Compare
                </button>
              )}
              <button
                onClick={() => setCompareList([])}
                className="text-xs text-slate-500 hover:text-[#101D3A] inline-flex items-center gap-1"
              >
                <X className="w-4 h-4" /> Clear
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {compareList.map((p) => (
              <div key={p.id} className="bg-white rounded-xl p-3 border border-cyan-200/80 text-xs space-y-1">
                <p className="font-bold text-[#101D3A]">{p.name}</p>
                <p className="text-[#101D3A] font-bold">₹{Number(p.price).toLocaleString('en-IN')}</p>
                <p className="text-slate-500">Rating: {p.rating}★ • Stock: {p.stock_quantity}</p>
                <div className="pt-1 border-t border-cyan-100 space-y-0.5 text-slate-500">
                  {Object.entries(p.specs || {}).map(([k, v]) => (
                    <p key={k}>
                      <span className="capitalize font-medium">{k}:</span> {v}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-[#DDFBFF] animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-cyan-200/80 p-10 text-center space-y-2">
          <p className="font-semibold text-[#101D3A]">No products match your filters.</p>
          <button
            onClick={() => {
              setQuery('');
              setCategory('all');
              setMaxPrice('');
            }}
            className="text-sm text-[#101D3A] font-semibold hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              isCompared={compareList.some((c) => c.id === p.id)}
              onToggleCompare={toggleCompare}
              onAskAI={(prod) =>
                onAskProductAI(`Tell me about ${prod.name} and its price, stock, and warranty`)
              }
            />
          ))}
        </div>
      )}
      {recentlyViewed.length > 0 && (
        <section className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#101D3A]">Recently Viewed Products</h2>
            <Link to="/wishlist" className="text-xs font-semibold text-[#101D3A] hover:underline">
              View Wishlist
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {recentlyViewed.slice(0, 5).map((item) => (
              <Link
                key={item.id}
                to={`/products/${encodeURIComponent(item.id)}`}
                className="bg-white rounded-2xl border border-cyan-200/80 p-3 hover:border-cyan-200/80 transition space-y-2"
              >
                <div className="aspect-[4/3] rounded-xl bg-[#F8FAFF] overflow-hidden">
                  {item.images[0] ? (
                    <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <p className="text-xs font-bold text-[#101D3A] line-clamp-2">{item.name}</p>
                <p className="text-sm font-extrabold text-[#101D3A]">
                  {formatINR(item.currentPrice, item.currency)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
