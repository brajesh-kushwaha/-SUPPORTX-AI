import { Link } from 'react-router-dom';
import { ArrowLeftRight, Heart, ShoppingBag, Trash2, Star } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatINR } from '@/data/catalogData';

export function WishlistPage() {
  const { wishlist, removeFromWishlist, recentlyViewed } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Heart className="w-6 h-6 text-rose-600 fill-rose-600" />
            <span>Saved Wishlist ({wishlist.length})</span>
          </h1>
          <p className="text-sm text-slate-600">
            Click any product to open full specifications, variants, and multi-marketplace comparison.
          </p>
        </div>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Browse Products</span>
        </Link>
      </div>

      {wishlist.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <Heart className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-base font-bold text-slate-900">Your wishlist is empty</p>
          <p className="text-sm text-slate-500">
            Tap the heart icon on any product card or product details page to save items here.
          </p>
          <Link
            to="/products"
            className="inline-block mt-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlist.map((product) => (
            <div
              key={product.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
            >
              <Link to={`/products/${encodeURIComponent(product.id)}`} className="block aspect-[4/3] bg-slate-100 overflow-hidden">
                {product.images[0] ? (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="w-full h-full object-cover hover:scale-105 transition duration-300"
                  />
                ) : null}
              </Link>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-indigo-600 uppercase">{product.brand}</span>
                    {product.rating ? (
                      <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {product.rating}
                      </span>
                    ) : null}
                  </div>
                  <Link
                    to={`/products/${encodeURIComponent(product.id)}`}
                    className="font-bold text-slate-900 hover:text-indigo-600 line-clamp-2"
                  >
                    {product.name}
                  </Link>
                  <p className="text-lg font-extrabold text-slate-900 mt-1">
                    {formatINR(product.currentPrice, product.currency)}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <Link
                    to={`/products/${encodeURIComponent(product.id)}`}
                    className="flex-1 text-center px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                  >
                    View Details
                  </Link>
                  <Link
                    to={`/compare/${encodeURIComponent(product.id)}`}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Compare
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product.id)}
                    aria-label="Remove from wishlist"
                    className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {recentlyViewed.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="text-lg font-bold text-slate-900">Recently Viewed</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentlyViewed.slice(0, 4).map((item) => (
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
