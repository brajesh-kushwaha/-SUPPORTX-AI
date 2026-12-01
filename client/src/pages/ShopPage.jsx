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
      const res = await api.get(`/products?${params.toString()}`);
      if (Array.isArray(res.data?.products)) {
        setProducts(res.data.products);
        registerExpressProducts(res.data.products);
      } else {
        setProducts(filterFallbackCatalog());
      }
    } catch {
      setProducts(filterFallbackCatalog());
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
    setSearchParams(nextParams, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, maxPrice, sort]);

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, sort]);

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
          <h1 className="text-2xl font-bold text-slate-900">Product Catalog</h1>
          <p className="text-sm text-slate-600">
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
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search headphones, watch..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm bg-white w-56"
            />
          </div>
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max ₹"
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white w-28"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="rating">Top Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filter
          </button>
        </form>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              category === cat
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {cat === 'all' ? 'All Categories' : cat}
          </button>
        ))}
      </div>

      {/* Side-by-side Compare Drawer */}
      {compareList.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-indigo-900 inline-flex items-center gap-2">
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
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                >
                  Ask Sales AI to Compare
                </button>
              )}
              <button
                onClick={() => setCompareList([])}
                className="text-xs text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
              >
                <X className="w-4 h-4" /> Clear
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {compareList.map((p) => (
              <div key={p.id} className="bg-white rounded-xl p-3 border border-indigo-100 text-xs space-y-1">
                <p className="font-bold text-slate-900">{p.name}</p>
                <p className="text-indigo-600 font-bold">₹{Number(p.price).toLocaleString('en-IN')}</p>
                <p className="text-slate-500">Rating: {p.rating}★ • Stock: {p.stock_quantity}</p>
                <div className="pt-1 border-t border-slate-100 space-y-0.5 text-slate-600">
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
            <div key={i} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <p className="font-semibold text-slate-800">No products match your filters.</p>
          <button
            onClick={() => {
              setQuery('');
              setCategory('all');
              setMaxPrice('');
            }}
            className="text-sm text-indigo-600 font-semibold hover:underline"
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
            <h2 className="text-lg font-bold text-slate-900">Recently Viewed Products</h2>
            <Link to="/wishlist" className="text-xs font-semibold text-indigo-600 hover:underline">
              View Wishlist
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {recentlyViewed.slice(0, 5).map((item) => (
              <Link
                key={item.id}
                to={`/products/${encodeURIComponent(item.id)}`}
                className="bg-white rounded-2xl border border-slate-200 p-3 hover:border-indigo-300 transition space-y-2"
              >
                <div className="aspect-[4/3] rounded-xl bg-slate-100 overflow-hidden">
                  {item.images[0] ? (
                    <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <p className="text-xs font-bold text-slate-900 line-clamp-2">{item.name}</p>
                <p className="text-sm font-extrabold text-indigo-700">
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
